import React from 'react';
import { MessageSquare, PanelLeftClose, PanelLeftOpen, RotateCw } from 'lucide-react';
import { Scenario, ScenarioId } from '@/lib/scenarios';
import ThemeToggle from './ThemeToggle';

interface ChatSidebarProps {
  scenarios: Scenario[];
  activeId: ScenarioId | null;
  onSelect: (id: ScenarioId) => void;
  onRestart: () => void;
  isPlaying: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({
  scenarios,
  activeId,
  onSelect,
  onRestart,
  isPlaying,
  collapsed,
  onToggleCollapsed,
}) => {
  if (collapsed) {
    // Rail-mode: just an expand button + theme toggle, plus a column of
    // round chat-pill markers so the user can jump straight into a chat
    // without first uncollapsing.
    return (
      <aside className="w-12 flex-shrink-0 h-full flex flex-col bg-surface-panel border-r border-outline items-center py-3 gap-2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label="Expand chat list"
          title="Expand chat list"
          className="p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-surface-hover transition-colors"
        >
          <PanelLeftOpen size={16} />
        </button>
        <div className="w-6 h-px bg-outline my-1" />
        {scenarios.map((s) => {
          const isActive = s.id === activeId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s.id)}
              title={s.title}
              aria-label={s.title}
              className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors border ${
                isActive
                  ? 'border-outline-strong bg-surface-hover text-accent2'
                  : 'border-transparent text-fg-muted hover:bg-surface-elevated hover:text-fg-secondary'
              }`}
            >
              <MessageSquare size={14} />
            </button>
          );
        })}
        <div className="mt-auto">
          <ThemeToggle />
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 flex-shrink-0 h-full flex flex-col bg-surface-panel border-r border-outline">
      <div className="px-4 py-4 border-b border-outline flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wide text-fg-muted mb-1">
            Circuit Oracle
          </div>
          <div className="text-sm text-fg font-semibold">Chats</div>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Collapse chat list"
            title="Collapse chat list"
            className="p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-surface-hover transition-colors"
          >
            <PanelLeftClose size={15} />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {scenarios.map((s) => {
          const isActive = s.id === activeId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s.id)}
              className={`w-full text-left rounded-md px-3 py-2.5 transition-colors group border ${
                isActive
                  ? 'bg-surface-hover border-outline-strong'
                  : 'border-transparent hover:bg-surface-elevated'
              }`}
            >
              <div className="flex items-start gap-2">
                <MessageSquare
                  size={14}
                  className={`mt-0.5 shrink-0 ${
                    isActive
                      ? 'text-accent2'
                      : 'text-fg-muted group-hover:text-fg-secondary'
                  }`}
                />
                <div className="min-w-0">
                  <div
                    className={`text-sm truncate ${
                      isActive ? 'text-fg' : 'text-fg-secondary'
                    }`}
                  >
                    {s.title}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {activeId && (
        <div className="p-2 border-t border-outline">
          <button
            type="button"
            onClick={onRestart}
            disabled={isPlaying}
            className={`w-full flex items-center justify-center gap-2 text-xs px-3 py-2 rounded-md border transition-colors ${
              isPlaying
                ? 'border-outline text-fg-faint cursor-not-allowed'
                : 'border-outline-strong text-fg-secondary hover:bg-surface-elevated'
            }`}
          >
            <RotateCw size={12} className={isPlaying ? 'animate-spin' : ''} />
            {isPlaying ? 'Running…' : 'Restart this chat'}
          </button>
        </div>
      )}
    </aside>
  );
};

export default ChatSidebar;
