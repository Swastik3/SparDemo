'use client';

import './globals.css';
import { useEffect, useMemo, useState } from 'react';
import ChatMessages from '@/components/ChatMessages';
import ChatSidebar from '@/components/ChatSidebar';
import InputForm from '@/components/InputForm';
import { SCENARIOS, ScenarioId, getScenario } from '@/lib/scenarios';
import { useReplay } from '@/lib/useReplay';

const COLLAPSE_KEY = 'circuit-oracle:sidebar-collapsed';

export default function Home() {
  const [activeId, setActiveId] = useState<ScenarioId | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const scenario = useMemo(
    () => (activeId ? getScenario(activeId) ?? null : null),
    [activeId],
  );
  const { items, inputDraft, stagedUpload, isPlaying, loadError, restart } =
    useReplay(scenario);

  // Persist + restore the sidebar collapse preference.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {
      /* ignore */
    }
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  return (
    <div className="bg-surface text-fg h-screen overflow-hidden flex">
      <ChatSidebar
        scenarios={SCENARIOS}
        activeId={activeId}
        onSelect={setActiveId}
        onRestart={restart}
        isPlaying={isPlaying}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />

      <div className="flex-1 min-w-0 flex flex-col h-full">
        <div className="w-full flex flex-col h-full px-8">
          <div className="flex justify-center items-center pt-6 pb-4">
            <h1 className="text-2xl font-bold text-center text-fg">
              Circuit Oracle
            </h1>
          </div>
          <div className="border-b border-outline mb-6" />

          <div className="flex-1 min-h-0 overflow-y-auto -mr-2 pr-2">
            {loadError && (
              <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-400">
                {loadError}
              </div>
            )}
            {scenario ? <ChatMessages items={items} /> : <EmptyState />}
          </div>

          <InputForm
            draft={inputDraft}
            stagedUpload={stagedUpload}
            scenario={scenario}
            isPlaying={isPlaying}
          />
        </div>
      </div>
    </div>
  );
}

const EmptyState: React.FC = () => (
  <div className="h-full flex flex-col items-center justify-center text-center px-6">
    <div className="text-lg text-fg font-semibold mb-2">
      Pick a chat to open
    </div>
    <div className="text-sm text-fg-muted max-w-md">
      Each chat in the sidebar is a replay of an experimental run of the
      Circuit Oracle.
    </div>
  </div>
);
