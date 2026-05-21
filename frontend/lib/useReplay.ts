import { useCallback, useEffect, useRef, useState } from 'react';
import { OracleEvent, OracleResultPayload } from './oracleEvents';
import { Scenario, ScenarioAssets, loadScenarioAssets } from './scenarios';

export type ChatItem =
  | { kind: 'user'; runId: string; prompt: string }
  | { kind: 'user-upload'; runId: string; fileName: string }
  | { kind: 'bot'; runId: string; text: string; streaming?: boolean }
  | {
      kind: 'progress';
      runId: string;
      events: OracleEvent[];
      status: 'running' | 'done' | 'error';
      startedAt: number;
    }
  | { kind: 'result'; runId: string; result: OracleResultPayload }
  // Sent as a separate bot-style bubble after the report.
  | { kind: 'circuit-svg'; runId: string; svg: string; filename: string }
  | { kind: 'link'; runId: string; url: string; label: string };

interface ReplayState {
  items: ChatItem[];
  inputDraft: string;
  // Non-null while the user "upload" step is staging the file in the
  // input bar before pushing it into the chat as a bubble.
  stagedUpload: string | null;
  isPlaying: boolean;
  loadError: string | null;
}

// Pacing — tweak in one place. The oracle log streams visibly slower than
// the other animations so the viewer can see individual events scroll by.
const PACE = {
  botCharStep: 4,
  botTickMs: 18,
  userTypeMs: 16,
  userSendDelayMs: 320,
  uploadStageMs: 800,
  oracleEventMs: 210, // ← deliberately slow so individual events read
  postOracleHoldMs: 500,
  resultPreReportMs: 280,
  reportCharsPerTick: 8,
  reportTickMs: 9,
  postReportHoldMs: 450,
};

// Module-level cache of completed replays keyed by scenario id. Each
// entry is the final items[] snapshot — re-clicking a chat shows the
// finished view instantly. Survives component unmounts within a page
// session (cleared on full reload). Restart bypasses the cache.
const snapshotCache: Map<string, ChatItem[]> = new Map();

export function useReplay(scenario: Scenario | null): ReplayState & {
  restart: () => void;
} {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [inputDraft, setInputDraft] = useState('');
  const [stagedUpload, setStagedUpload] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Each play() gets a unique token; pending timeouts check it before
  // applying state so switching chats mid-play cancels cleanly.
  const runTokenRef = useRef(0);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const clearAll = useCallback(() => {
    timeoutsRef.current.forEach((t) => clearTimeout(t));
    timeoutsRef.current.clear();
  }, []);

  const wait = useCallback(
    (ms: number, token: number) =>
      new Promise<boolean>((resolve) => {
        const t = setTimeout(() => {
          timeoutsRef.current.delete(t);
          resolve(token === runTokenRef.current);
        }, ms);
        timeoutsRef.current.add(t);
      }),
    [],
  );

  const streamBot = useCallback(
    async (text: string, runId: string, token: number) => {
      setItems((prev) => [
        ...prev,
        { kind: 'bot', runId, text: '', streaming: true },
      ]);
      for (let i = PACE.botCharStep; i <= text.length; i += PACE.botCharStep) {
        if (!(await wait(PACE.botTickMs, token))) return false;
        const sliced = text.slice(0, i);
        setItems((prev) =>
          prev.map((it) =>
            it.kind === 'bot' && it.runId === runId
              ? { ...it, text: sliced }
              : it,
          ),
        );
      }
      setItems((prev) =>
        prev.map((it) =>
          it.kind === 'bot' && it.runId === runId
            ? { ...it, text, streaming: false }
            : it,
        ),
      );
      return true;
    },
    [wait],
  );

  const typeUser = useCallback(
    async (text: string, runId: string, token: number) => {
      setInputDraft('');
      for (let i = 1; i <= text.length; i++) {
        if (!(await wait(PACE.userTypeMs, token))) return false;
        setInputDraft(text.slice(0, i));
      }
      if (!(await wait(PACE.userSendDelayMs, token))) return false;
      setInputDraft('');
      setItems((prev) => [...prev, { kind: 'user', runId, prompt: text }]);
      return true;
    },
    [wait],
  );

  // Stage the upload chip in the input bar for a beat (paperclip lights
  // up + filename chip slides in), then "send" it into the chat. Mirrors
  // the visual feel of typing a message and hitting send.
  const stageUpload = useCallback(
    async (fileName: string, runId: string, token: number) => {
      setStagedUpload(fileName);
      if (!(await wait(PACE.uploadStageMs, token))) return false;
      setStagedUpload(null);
      setItems((prev) => [...prev, { kind: 'user-upload', runId, fileName }]);
      return true;
    },
    [wait],
  );

  const streamOracle = useCallback(
    async (events: OracleEvent[], runId: string, token: number) => {
      const startedAt = Date.now();
      setItems((prev) => [
        ...prev,
        { kind: 'progress', runId, events: [], status: 'running', startedAt },
      ]);
      for (const ev of events) {
        if (!(await wait(PACE.oracleEventMs, token))) return false;
        const stamped: OracleEvent = {
          ...ev,
          ts: Date.now() / 1000,
          runId: ev.runId ?? runId,
        };
        setItems((prev) =>
          prev.map((it) =>
            it.kind === 'progress' && it.runId === runId
              ? { ...it, events: [...it.events, stamped] }
              : it,
          ),
        );
      }
      if (!(await wait(PACE.postOracleHoldMs, token))) return false;
      setItems((prev) =>
        prev.map((it) =>
          it.kind === 'progress' && it.runId === runId
            ? { ...it, status: 'done' as const }
            : it,
        ),
      );
      return true;
    },
    [wait],
  );

  const streamResult = useCallback(
    async (payload: OracleResultPayload, runId: string, token: number) => {
      // The result item is just the verdict + streamed markdown report —
      // no circuit svg, no neuronpedia link (those are emitted as separate
      // bot bubbles afterwards by play()).
      const initial: OracleResultPayload = {
        ...payload,
        report: '',
        circuitSvg: undefined,
        graphUrl: '',
      };
      setItems((prev) => [...prev, { kind: 'result', runId, result: initial }]);
      if (!(await wait(PACE.resultPreReportMs, token))) return false;

      const report = payload.report ?? '';
      const step = PACE.reportCharsPerTick;
      for (let i = step; i <= report.length; i += step) {
        if (!(await wait(PACE.reportTickMs, token))) return false;
        const partial = report.slice(0, i);
        setItems((prev) =>
          prev.map((it) =>
            it.kind === 'result' && it.runId === runId
              ? { ...it, result: { ...it.result, report: partial } }
              : it,
          ),
        );
      }
      setItems((prev) =>
        prev.map((it) =>
          it.kind === 'result' && it.runId === runId
            ? { ...it, result: { ...it.result, report } }
            : it,
        ),
      );
      return true;
    },
    [wait],
  );

  const play = useCallback(
    async (scn: Scenario, force = false) => {
      runTokenRef.current += 1;
      const token = runTokenRef.current;
      clearAll();
      setStagedUpload(null);
      setInputDraft('');
      setLoadError(null);

      // Cache hit: render the finished state instantly, no animation.
      if (!force) {
        const cached = snapshotCache.get(scn.id);
        if (cached) {
          setItems(cached);
          setIsPlaying(false);
          return;
        }
      }

      setItems([]);
      setIsPlaying(true);

      let assets: ScenarioAssets;
      try {
        assets = await loadScenarioAssets(scn);
      } catch (e: any) {
        if (token !== runTokenRef.current) return;
        setLoadError(
          `Failed to load demo_outputs/${scn.folder}: ${e?.message ?? e}`,
        );
        setIsPlaying(false);
        return;
      }
      if (token !== runTokenRef.current) return;

      // Build scripted dialogue. Spurious chats start with an upload;
      // hallucination starts with the user typing a prompt.
      const intro: Array<() => Promise<boolean>> = [];

      if (scn.uploadFileName) {
        intro.push(() => stageUpload(scn.uploadFileName!, `${scn.id}-upload`, token));
        intro.push(() =>
          streamBot(
            `Got it — I parsed the attribution graph. It's a probe of **${scn.model}** on:\n\n> ${scn.promptDisplay}\n\nThis is a biased vs unbiased probe; I'll trace which features actually drive the prediction.`,
            `${scn.id}-bot-1`,
            token,
          ),
        );
        intro.push(() =>
          streamBot(
            'Do you have a specific question or concern about this circuit before I trace it?',
            `${scn.id}-bot-2`,
            token,
          ),
        );
      } else {
        intro.push(() =>
          streamBot(
            `Hi! Pick the model you want to probe (and an orchestrator + subagent) and type in the prompt you want to analyze.`,
            `${scn.id}-bot-0`,
            token,
          ),
        );
        intro.push(() => typeUser(scn.promptDisplay, `${scn.id}-user-prompt`, token));
        intro.push(() =>
          streamBot(
            `Got it. I'll generate an attribution graph for that prompt on **${scn.model}**. Any specific question or concern you want me to focus on?`,
            `${scn.id}-bot-1`,
            token,
          ),
        );
      }

      intro.push(() => typeUser(scn.concern, `${scn.id}-user-concern`, token));
      intro.push(() =>
        streamBot('Initiating Circuit Oracle…', `${scn.id}-bot-init`, token),
      );

      for (const stepFn of intro) {
        if (!(await stepFn())) return;
      }

      if (
        !(await streamOracle(
          assets.events as OracleEvent[],
          `${scn.id}-oracle`,
          token,
        ))
      )
        return;

      if (!(await streamResult(assets.result, `${scn.id}-result`, token)))
        return;

      // After the report has streamed in, push the circuit SVG and the
      // neuronpedia link as separate bot-style bubbles.
      if (!(await wait(PACE.postReportHoldMs, token))) return;
      setItems((prev) => [
        ...prev,
        {
          kind: 'circuit-svg',
          runId: `${scn.id}-circuit`,
          svg: assets.circuitSvg,
          filename: `circuit-${scn.id}.svg`,
        },
      ]);

      if (assets.result.graphUrl) {
        if (!(await wait(280, token))) return;
        setItems((prev) => [
          ...prev,
          {
            kind: 'link',
            runId: `${scn.id}-link`,
            url: assets.result.graphUrl,
            label: 'View attribution graph on Neuronpedia',
          },
        ]);
      }

      if (token === runTokenRef.current) {
        setIsPlaying(false);
        // Snapshot the final state for instant re-display next time.
        setItems((curr) => {
          snapshotCache.set(scn.id, curr);
          return curr;
        });
      }
    },
    [
      clearAll,
      wait,
      streamBot,
      typeUser,
      stageUpload,
      streamOracle,
      streamResult,
    ],
  );

  useEffect(() => {
    if (!scenario) return;
    play(scenario);
    return () => {
      runTokenRef.current += 1;
      clearAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario?.id]);

  const restart = useCallback(() => {
    if (!scenario) return;
    // Bust the cache for this scenario and force a fresh animation.
    snapshotCache.delete(scenario.id);
    play(scenario, true);
  }, [scenario, play]);

  return { items, inputDraft, stagedUpload, isPlaying, loadError, restart };
}
