import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import {
  OracleEvent,
  formatOracleEvent,
  phaseIcon,
} from '@/lib/oracleEvents';

interface OracleProgressProps {
  events: OracleEvent[];
  status: 'running' | 'done' | 'error';
  error?: string;
}

const MAX_VISIBLE_EVENTS = 200;
const DEFAULT_LOG_HEIGHT = 256;
const MIN_LOG_HEIGHT = 96;
const MAX_LOG_HEIGHT = 1200;

const OracleProgress: React.FC<OracleProgressProps> = ({
  events,
  status,
  error,
}) => {
  const [expanded, setExpanded] = useState<boolean>(true);
  const [logHeight, setLogHeight] = useState<number>(DEFAULT_LOG_HEIGHT);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current && expanded) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events.length, expanded]);

  const currentPhaseLabel = useMemo(() => {
    if (status === 'error') return error ?? 'Oracle run failed';
    if (status === 'done') return 'Oracle run complete';
    if (events.length === 0) return 'Starting oracle run…';
    return formatOracleEvent(events[events.length - 1]);
  }, [events, status, error]);

  const shown = events.slice(-MAX_VISIBLE_EVENTS);
  const truncated = events.length - shown.length;

  const handleResizeStart = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = logHeight;
    const onMove = (moveEvent: MouseEvent) => {
      const next = startHeight + (moveEvent.clientY - startY);
      setLogHeight(Math.min(MAX_LOG_HEIGHT, Math.max(MIN_LOG_HEIGHT, next)));
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'ns-resize';
  };

  return (
    <div className="bg-surface-panel border border-outline rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-surface-hover transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {expanded ? (
            <ChevronDown size={14} className="text-fg-muted shrink-0" />
          ) : (
            <ChevronRight size={14} className="text-fg-muted shrink-0" />
          )}
          {status === 'running' ? (
            <Loader2 size={14} className="text-accent2 animate-spin shrink-0" />
          ) : status === 'error' ? (
            <span className="text-red-400 shrink-0">⨯</span>
          ) : (
            <span className="text-green-500 shrink-0">✓</span>
          )}
          <span className="text-sm text-fg-secondary truncate">{currentPhaseLabel}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-fg-muted shrink-0 ml-3">
          <span>{events.length} events</span>
        </div>
      </button>

      {expanded && (
        <>
          <div
            ref={logRef}
            style={{ height: logHeight }}
            className="overflow-y-auto border-t border-outline bg-surface font-mono text-xs"
          >
            {truncated > 0 && (
              <div className="px-4 py-1.5 text-fg-faint italic border-b border-outline">
                … {truncated} earlier events hidden
              </div>
            )}
            {shown.length === 0 ? (
              <div className="px-4 py-3 text-fg-faint">Waiting for first event…</div>
            ) : (
              shown.map((ev, i) => (
                <div
                  key={i}
                  className="px-4 py-1 flex gap-2 hover:bg-surface-elevated border-b border-outline/40 last:border-b-0"
                >
                  <span className="shrink-0 w-4 text-center text-fg-muted">{phaseIcon(ev.phase)}</span>
                  <span className="text-fg-secondary break-all">{formatOracleEvent(ev)}</span>
                </div>
              ))
            )}
            {status === 'error' && error && (
              <div className="px-4 py-2 text-red-400 border-t border-outline">
                Error: {error}
              </div>
            )}
          </div>
          <div
            onMouseDown={handleResizeStart}
            onDoubleClick={() => setLogHeight(DEFAULT_LOG_HEIGHT)}
            title="Drag to resize · double-click to reset"
            className="h-2 cursor-ns-resize bg-surface border-t border-outline hover:bg-surface-hover flex items-center justify-center group"
          >
            <div className="w-10 h-0.5 bg-outline-strong group-hover:bg-fg-muted rounded-full" />
          </div>
        </>
      )}
    </div>
  );
};

export default OracleProgress;
