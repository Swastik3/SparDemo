export type OraclePhase =
  | 'graph_generating'
  | 'graph_generated'
  | 'graph_fetching'
  | 'graph_received'
  | 'tokenizer_loaded'
  | 'graph_adapted'
  | 'oracle_started'
  | 'tool_called'
  | 'tool_returned'
  | 'subagent_spawned'
  | 'subagent_hop'
  | 'feature_inspected'
  | 'subagent_finished'
  | 'circuit_built'
  | 'judge_started'
  | 'judge_finished'
  | 'oracle_finished';

export interface OracleEvent {
  phase: OraclePhase | string;
  ts: number;
  runId: string;
  subagentId?: string | number;
  label?: string;
  meta?: Record<string, unknown>;
}

export interface JudgeFeature {
  id: string;
  label?: string;
  reason?: string;
}

export interface JudgeResult {
  judge_skipped?: boolean;
  spurious_features?: JudgeFeature[];
  causal_features?: JudgeFeature[];
  other_features?: JudgeFeature[];
  n_spurious?: number;
  n_causal?: number;
  n_other?: number;
  spurious_fraction?: number | null;
  dominant?: 'spurious' | 'causal' | 'mixed' | 'none' | string;
  notes?: string;
  judge_model?: string;
  error?: string;
}

export interface OracleResultPayload {
  runId: string;
  report: string;
  prediction: 'HALLUCINATED' | 'FAITHFUL' | string;
  confidence: number;
  score?: number;
  graphUrl: string;
  circuitSvg?: string;
  slug?: string;
  cost?: number;
  // Spurious-correlation track extras (absent for hallucination runs)
  task?: 'hallucination' | 'spurious-correlation' | string;
  dataset?: string | null;
  promptId?: string;
  spuriousFraction?: number | null;
  judgeDominant?: 'spurious' | 'causal' | 'mixed' | 'none' | string;
  judge?: JudgeResult;
}

export interface OracleErrorPayload {
  runId: string;
  message: string;
}

const PHASE_LABELS: Record<string, string> = {
  graph_generating: 'Requesting attribution graph from Neuronpedia',
  graph_generated: 'Attribution graph ready',
  graph_fetching: 'Downloading graph JSON',
  graph_received: 'Probe graph loaded',
  tokenizer_loaded: 'Tokenizer loaded',
  graph_adapted: 'Graph adapter built',
  oracle_started: 'Oracle starting',
  tool_called: 'Tool called',
  tool_returned: 'Tool returned',
  subagent_spawned: 'Subagent spawned',
  subagent_hop: 'Subagent hop',
  feature_inspected: 'Feature inspected',
  subagent_finished: 'Subagent finished',
  circuit_built: 'Circuit built',
  judge_started: 'Running LLM judge',
  judge_finished: 'Judge done',
  oracle_finished: 'Oracle done',
};

const PHASE_ICONS: Record<string, string> = {
  graph_generating: '⟶',
  graph_generated: '✓',
  graph_fetching: '↓',
  graph_received: '📄',
  tokenizer_loaded: '✓',
  graph_adapted: '✓',
  oracle_started: '⟶',
  tool_called: '🔧',
  tool_returned: '↩',
  subagent_spawned: '⤴',
  subagent_hop: '↳',
  feature_inspected: '🔍',
  subagent_finished: '✓',
  circuit_built: '✓',
  judge_started: '⚖',
  judge_finished: '✓',
  oracle_finished: '✓',
};

export function phaseIcon(phase: string): string {
  return PHASE_ICONS[phase] ?? '•';
}

export function formatOracleEvent(ev: OracleEvent): string {
  const base = PHASE_LABELS[ev.phase] ?? ev.phase;
  const parts: string[] = [base];
  if (ev.subagentId !== undefined) parts.push(`#${ev.subagentId}`);
  if (ev.label) parts.push(ev.label);
  if (ev.meta) {
    const meta = ev.meta;
    if (typeof meta.tool === 'string') parts.push(String(meta.tool));
    if (typeof meta.feature === 'string') parts.push(String(meta.feature));
    if (typeof meta.hop === 'number' && typeof meta.maxHops === 'number') {
      parts.push(`hop ${meta.hop}/${meta.maxHops}`);
    }
    if (typeof meta.numNodes === 'number' && typeof meta.numLinks === 'number') {
      parts.push(`${meta.numNodes} nodes / ${meta.numLinks} links`);
    }
    if (typeof meta.turns === 'number') parts.push(`turns=${meta.turns}`);
    if (typeof meta.cost === 'number') parts.push(`$${meta.cost.toFixed(2)}`);
  }
  return parts.join(' · ');
}

export function formatTimestamp(ts: number): string {
  const date = new Date(ts * 1000 < 1e12 ? ts * 1000 : ts);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

let cachedTimezoneLabel: string | null = null;

export function getTimezoneLabel(): string {
  if (cachedTimezoneLabel !== null) return cachedTimezoneLabel;
  try {
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZoneName: 'short',
    }).formatToParts(new Date());
    const tz = parts.find((p) => p.type === 'timeZoneName')?.value;
    cachedTimezoneLabel = tz ?? 'local';
  } catch {
    cachedTimezoneLabel = 'local';
  }
  return cachedTimezoneLabel;
}
