import React from 'react';
import { JudgeResult, OracleResultPayload } from '@/lib/oracleEvents';
import Markdown from './Markdown';

interface OracleResultCardProps {
  result: OracleResultPayload;
}

const predictionStyle = (prediction: string) => {
  const p = prediction.toUpperCase();
  if (p.includes('HALLUCIN')) {
    return 'bg-red-500/15 text-red-500 border-red-500/40 dark:text-red-300';
  }
  if (p.includes('FAITHFUL') || p.includes('OK') || p.includes('CORRECT')) {
    return 'bg-green-500/15 text-green-600 border-green-500/40 dark:text-green-300';
  }
  return 'bg-yellow-500/15 text-yellow-600 border-yellow-500/40 dark:text-yellow-300';
};

const dominantStyle = (dominant?: string) => {
  switch ((dominant || '').toLowerCase()) {
    case 'spurious':
      return 'bg-orange-500/15 text-orange-600 border-orange-500/40 dark:text-orange-300';
    case 'causal':
      return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/40 dark:text-emerald-300';
    case 'mixed':
      return 'bg-yellow-500/15 text-yellow-600 border-yellow-500/40 dark:text-yellow-300';
    case 'none':
    default:
      return 'bg-fg-muted/15 text-fg-secondary border-outline-strong';
  }
};

const dominantLabel = (dominant?: string) => {
  switch ((dominant || '').toLowerCase()) {
    case 'spurious':
      return 'SPURIOUS-DOMINANT';
    case 'causal':
      return 'CAUSAL-DOMINANT';
    case 'mixed':
      return 'MIXED';
    case 'none':
      return 'INCONCLUSIVE';
    default:
      return (dominant || 'UNKNOWN').toUpperCase();
  }
};

const SpuriousFractionBar: React.FC<{ value: number | null | undefined }> = ({
  value,
}) => {
  if (typeof value !== 'number') return null;
  const dotColor = value >= 0.5 ? 'bg-orange-400' : 'bg-emerald-400';
  return (
    <div className="flex items-center gap-2 text-xs text-fg-secondary">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span>
        Spurious fraction{' '}
        <span className="font-mono text-fg">{value.toFixed(2)}</span>
        <span className="text-fg-faint"> / 0.50</span>
      </span>
    </div>
  );
};

const isSpuriousRun = (result: OracleResultPayload): boolean =>
  result.task === 'spurious-correlation' ||
  (!!result.judge && result.judge.judge_skipped !== true) ||
  typeof result.spuriousFraction === 'number';

// Rendered inside a bot-style bubble (background + padding are provided
// by ChatMessages). No outer card chrome of its own.
const OracleResultCard: React.FC<OracleResultCardProps> = ({ result }) => {
  const confidencePct = Math.round(result.confidence * 100);
  const spurious = isSpuriousRun(result);
  const judge: JudgeResult | undefined = result.judge;
  const dominant = result.judgeDominant ?? judge?.dominant;

  return (
    <div className="space-y-3">
      {spurious ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`px-3 py-1 rounded-md border text-xs font-semibold tracking-wide ${dominantStyle(
                dominant,
              )}`}
            >
              {dominantLabel(dominant)}
            </div>
            {result.dataset && (
              <div className="px-2 py-1 rounded text-xs font-mono bg-surface-elevated border border-outline text-fg-secondary">
                {result.dataset}
              </div>
            )}
            {typeof result.cost === 'number' && (
              <div className="text-xs text-fg-muted ml-auto tabular-nums">
                ${result.cost.toFixed(3)}
              </div>
            )}
          </div>
          <SpuriousFractionBar value={result.spuriousFraction ?? judge?.spurious_fraction} />
          {judge?.notes && (
            <div className="text-xs text-fg-secondary italic">
              Judge: {judge.notes}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`px-3 py-1 rounded-md border text-xs font-semibold tracking-wide ${predictionStyle(
              result.prediction,
            )}`}
          >
            {result.prediction}
          </div>
          <div className="px-3 py-1 rounded-md border border-accent2/40 bg-accent2/10 text-accent2 text-xs font-semibold tabular-nums">
            Confidence: {confidencePct}%
            {typeof result.score === 'number' && (
              <span className="text-accent2/70 font-normal ml-2">
                (score {result.score.toFixed(1)}/10)
              </span>
            )}
          </div>
          {typeof result.cost === 'number' && (
            <div className="text-xs text-fg-muted ml-auto tabular-nums">
              ${result.cost.toFixed(3)}
            </div>
          )}
        </div>
      )}

      {result.report && (
        <Markdown className="text-sm text-fg-secondary leading-relaxed">
          {result.report}
        </Markdown>
      )}
    </div>
  );
};

export default OracleResultCard;
