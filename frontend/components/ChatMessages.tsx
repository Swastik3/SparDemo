'use client';

import React, { useEffect, useRef } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { ChatItem } from '@/lib/useReplay';
import OracleProgress from './OracleProgress';
import OracleResultCard from './OracleResultCard';
import CircuitBubble from './CircuitBubble';
import Markdown from './Markdown';

interface ChatMessagesProps {
  items: ChatItem[];
}

// Wrap content rendered "from the bot" in a consistent bubble shell so
// every left-aligned message (bot text, oracle progress, result, circuit
// image, links) reads as a single chat blob.
const BotBubble: React.FC<{
  children: React.ReactNode;
  fill?: boolean;
  bare?: boolean;
}> = ({ children, fill, bare }) => (
  <div className={`flex justify-start animate-msg-in`}>
    <div
      className={[
        'min-w-0',
        fill ? 'w-full max-w-[90%]' : 'max-w-[80%]',
        bare
          ? ''
          : 'rounded-2xl px-4 py-3 bg-surface-bot border border-outline',
      ]
        .join(' ')
        .trim()}
    >
      {children}
    </div>
  </div>
);

const ChatMessages: React.FC<ChatMessagesProps> = ({ items }) => {
  // Stick-to-bottom: only auto-scroll when the user is already at the
  // bottom of the scroller; use instant scrollTop so frequent streaming
  // updates don't chain smooth-scroll animations into janky jumps.
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef<boolean>(true);

  useEffect(() => {
    const scroller = findScroller(wrapperRef.current);
    if (!scroller) return;
    const onScroll = () => {
      const gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
      stickRef.current = gap < 60;
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!stickRef.current) return;
    const scroller = findScroller(wrapperRef.current);
    if (!scroller) return;
    scroller.scrollTop = scroller.scrollHeight;
  }, [items]);

  return (
    <div ref={wrapperRef} className="flex-1 mb-4 space-y-4">
      {items.map((item) => {
        if (item.kind === 'user') {
          return (
            <div key={`u-${item.runId}`} className="flex justify-end animate-msg-in">
              <div className="max-w-[70%] rounded-2xl py-3 px-5 bg-surface-user">
                <p className="text-fg whitespace-pre-line">{item.prompt}</p>
              </div>
            </div>
          );
        }
        if (item.kind === 'user-upload') {
          return (
            <div key={`uu-${item.runId}`} className="flex justify-end animate-msg-in">
              <div className="max-w-[70%] rounded-2xl py-2.5 px-4 bg-surface-user flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-surface-elevated flex items-center justify-center flex-shrink-0">
                  <FileText size={14} className="text-accent2" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wide text-fg-muted">
                    Uploaded graph
                  </div>
                  <div className="text-sm text-fg truncate font-mono">
                    {item.fileName}
                  </div>
                </div>
              </div>
            </div>
          );
        }
        if (item.kind === 'bot') {
          return (
            <BotBubble key={`b-${item.runId}`}>
              <Markdown compact>{item.text}</Markdown>
              {item.streaming && (
                <span className="inline-block w-1.5 h-4 align-middle bg-fg-muted/60 ml-0.5 animate-pulse" />
              )}
            </BotBubble>
          );
        }
        if (item.kind === 'progress') {
          return (
            <BotBubble key={`p-${item.runId}`} fill bare>
              <OracleProgress events={item.events} status={item.status} />
            </BotBubble>
          );
        }
        if (item.kind === 'circuit-svg') {
          return (
            <BotBubble key={`c-${item.runId}`} bare>
              <CircuitBubble svg={item.svg} filename={item.filename} />
            </BotBubble>
          );
        }
        if (item.kind === 'link') {
          return (
            <BotBubble key={`l-${item.runId}`}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-accent2 hover:underline"
              >
                {item.label}
                <ExternalLink size={13} />
              </a>
            </BotBubble>
          );
        }
        return (
          <BotBubble key={`r-${item.runId}`} fill>
            <OracleResultCard result={item.result} />
          </BotBubble>
        );
      })}
    </div>
  );
};

// Walk up from a node to find the nearest scrollable ancestor.
const findScroller = (node: HTMLElement | null): HTMLElement | null => {
  let el = node?.parentElement ?? null;
  while (el) {
    const style = getComputedStyle(el);
    if (/auto|scroll|overlay/.test(style.overflowY)) return el;
    el = el.parentElement;
  }
  return null;
};

export default ChatMessages;
