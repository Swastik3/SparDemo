import React from 'react';
import { Paperclip, Send, FileText, X } from 'lucide-react';
import { Scenario } from '@/lib/scenarios';

interface InputFormProps {
  draft: string;
  stagedUpload: string | null;
  scenario: Scenario | null;
  isPlaying: boolean;
}

const MODEL_CHOICES = ['qwen3-4b', 'gemma-2-2b', 'gemma-2-2b-it'];
const ORCH_CHOICES = ['openai/gpt-5.4', 'anthropic/claude-opus-4-7', 'openai/gpt-oss-120b'];
const SUBAGENT_CHOICES = ['openai/gpt-oss-120b', 'openai/gpt-5.4', 'anthropic/claude-haiku-4-5'];

// Visual-only input bar. None of the controls are wired — this is a demo
// UI. Selecting a chat in the sidebar sets the dropdowns to match that
// scenario's intended model / orchestrator / subagent.
const InputForm: React.FC<InputFormProps> = ({
  draft,
  stagedUpload,
  scenario,
  isPlaying,
}) => {
  const model = scenario?.model ?? 'qwen3-4b';
  const orchestrator = scenario?.orchestrator ?? 'openai/gpt-5.4';
  const subagent = scenario?.subagent ?? 'openai/gpt-oss-120b';

  const placeholder = scenario
    ? 'Open a chat from the sidebar to switch…'
    : 'Pick a chat from the sidebar to begin…';

  return (
    <div className="flex-shrink-0 pt-3 pb-2">
      <div className="bg-surface-elevated rounded-lg border border-outline-strong">
        {/* Staged upload chip (shown briefly while the user-upload step
            is "sending" — then it pushes into the chat as a message). */}
        {stagedUpload && (
          <div className="mx-3 mt-3 inline-flex items-center gap-2 rounded-md bg-surface-hover border border-outline px-2 py-1.5 text-xs animate-msg-in">
            <FileText size={13} className="text-accent2" />
            <span className="font-mono text-fg-secondary truncate max-w-[28ch]">
              {stagedUpload}
            </span>
            <X size={12} className="text-fg-faint" />
          </div>
        )}

        {/* Text + upload + send */}
        <div className="flex items-end gap-2 px-3 pt-3">
          <button
            type="button"
            disabled
            aria-label="Upload graph"
            title="Upload graph (demo)"
            className={`p-2 rounded-md transition-colors flex-shrink-0 ${
              stagedUpload
                ? 'text-accent2 bg-accent2/10'
                : 'text-fg-muted hover:text-fg hover:bg-surface-hover'
            }`}
          >
            <Paperclip size={18} />
          </button>

          <div
            className={`flex-1 min-h-[2.25rem] text-sm py-2 px-1 whitespace-pre-wrap break-words ${
              draft ? 'text-fg' : 'text-fg-muted'
            }`}
          >
            {draft || (stagedUpload ? '' : placeholder)}
            {draft && (
              <span className="inline-block w-[2px] h-4 align-middle bg-fg ml-0.5 animate-pulse" />
            )}
          </div>

          <button
            type="button"
            disabled
            aria-label="Send"
            className={`p-2 rounded-md transition-colors flex-shrink-0 ${
              isPlaying
                ? 'bg-accent2/30 text-fg-inverse/70 cursor-not-allowed'
                : 'bg-accent2/60 text-fg-inverse cursor-not-allowed'
            }`}
          >
            {isPlaying ? (
              <div className="w-5 h-5 border-2 border-t-fg-inverse/70 border-fg-inverse/30 rounded-full animate-spin" />
            ) : (
              <Send size={20} />
            )}
          </button>
        </div>

        {/* Model pickers — visually present but inert */}
        <div className="border-t border-outline mt-2 px-3 py-2 flex flex-wrap items-center gap-3 text-xs">
          <PickerDisplay label="Model" value={model} options={MODEL_CHOICES} />
          <span className="text-fg-faint">·</span>
          <PickerDisplay label="Orchestrator" value={orchestrator} options={ORCH_CHOICES} />
          <span className="text-fg-faint">·</span>
          <PickerDisplay label="Subagent" value={subagent} options={SUBAGENT_CHOICES} />
        </div>
      </div>
    </div>
  );
};

const PickerDisplay: React.FC<{
  label: string;
  value: string;
  options: string[];
}> = ({ label, value, options }) => (
  <label className="inline-flex items-center gap-1.5">
    <span className="text-fg-muted uppercase tracking-wide text-[10px]">{label}</span>
    <select
      value={value}
      disabled
      onChange={() => {}}
      className="bg-surface border border-outline-strong rounded-md text-fg-secondary px-2 py-1 text-xs disabled:opacity-100 appearance-none pr-6"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.5'><polyline points='6 9 12 15 18 9'/></svg>\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 6px center',
      }}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
      {!options.includes(value) && <option value={value}>{value}</option>}
    </select>
  </label>
);

export default InputForm;
