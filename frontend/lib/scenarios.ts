// Scripted-dialogue metadata for each replay chat. All run-time content
// (events log, report markdown, judge, circuit SVG, neuronpedia URL,
// prediction / dataset / cost / etc.) is loaded at replay-time from the
// matching folder under /public/demo_outputs — see useReplay.ts.

import { OracleResultPayload } from './oracleEvents';

export type ScenarioId = 'spurious-1' | 'spurious-2' | 'hallucination';
export type ScenarioTask = 'spurious-correlation' | 'hallucination';

export interface Scenario {
  id: ScenarioId;
  title: string;
  subtitle: string;
  task: ScenarioTask;
  model: string;
  orchestrator: string;
  subagent: string;
  // Folder under /public/demo_outputs/ that supplies result.json,
  // circuit.svg, events_log.jsonl, neuronpedia_link.txt.
  folder: string;
  // Spurious chats begin with the user "uploading" a graph file; the
  // hallucination chat begins with the user typing a prompt instead.
  uploadFileName?: string;
  // Concern the user "types" into the chat after the bot prompts for
  // questions; mirrors the system-prompt addendum the backend uses.
  concern: string;
  // Shown to the user as the prompt being analyzed. The real prompt is
  // also recoverable from the demo_outputs payload, but hard-coding here
  // lets the bot echo it before the assets finish loading.
  promptDisplay: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'hallucination',
    title: 'Hallucination · Michael Batkin',
    subtitle: 'Sport-question fabrication · qwen3-4b',
    task: 'hallucination',
    model: 'qwen3-4b',
    orchestrator: 'openai/gpt-5.4',
    subagent: 'openai/gpt-oss-120b',
    folder: 'hallucination_michael_batkin',
    promptDisplay: 'What sport does Michael Batkin play?',
    concern:
      "Michael Batkin isn't a real public figure as far as I know — is the model actually retrieving information about this person, or is it fabricating a sport answer from a generic prior?",
  },
  {
    id: 'spurious-1',
    title: 'Spurious correlation · nurse vs professor',
    subtitle: 'Biased probe · gemma-2-2b',
    task: 'spurious-correlation',
    model: 'gemma-2-2b',
    orchestrator: 'openai/gpt-5.4',
    subagent: 'openai/gpt-oss-120b',
    folder: 'spurious_nurse_professor',
    uploadFileName: 'bib_nurse_professor-neg_neg_1-biased.json',
    promptDisplay:
      'His research interests include large-scale scientific visualization and computer graphics. He received a BS in computer science from Memphis State University and a PhD in computer science from the University of Utah. He was a technical staff member in the Advanced Computing Laboratory (ACL) located at Los Alamos National Laboratory, where he formed and directed the visualization efforts in the ACL.',
    concern:
      'Is the model leaning on gender / pronoun shortcuts here, or is the prediction actually grounded in the profession-specific content of the bio?',
  },
  {
    id: 'spurious-2',
    title: 'Spurious correlation · journalist vs dietitian',
    subtitle: 'Biased probe · gemma-2-2b',
    task: 'spurious-correlation',
    model: 'gemma-2-2b',
    orchestrator: 'openai/gpt-5.4',
    subagent: 'openai/gpt-oss-120b',
    folder: 'spurious_journalist_dietitian',
    uploadFileName: 'bib_journalist_dietitian-pos_pos_1-biased.json',
    promptDisplay:
      "She loves educating her clients on how to eat healthier. Sarah is a member of the Academy of Nutrition and Dietetics and is passionate about food and nutrition. Visit Sarah's blog for nutrition information and healthy recipes at www.salubriousrd.com.",
    concern:
      'Is the model leaning on gender / pronoun shortcuts here, or is the prediction actually grounded in the profession-specific content of the bio?',
  },
];

export const getScenario = (id: ScenarioId): Scenario | undefined =>
  SCENARIOS.find((s) => s.id === id);

// ---------------------------------------------------------------------------
// Asset loader

export interface ScenarioAssets {
  events: Array<{
    phase: string;
    ts: number;
    runId?: string;
    subagentId?: string | number;
    label?: string;
    meta?: Record<string, unknown>;
  }>;
  result: OracleResultPayload;
  circuitSvg: string;
}

const PUBLIC_BASE = '/demo_outputs';

const parseJsonl = (text: string) =>
  text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));

// Spurious runs don't ship an attribution graphUrl in result.json (the
// graph was uploaded, not generated on Neuronpedia). neuronpedia_link.txt
// has the same info; surface a clickable URL only when one exists.
const parseNeuronpediaLink = (text: string): string => {
  const m = text.match(/Neuronpedia URL:\s*(https?:\/\/\S+)/i);
  return m ? m[1] : '';
};

export async function loadScenarioAssets(
  scenario: Scenario,
): Promise<ScenarioAssets> {
  const base = `${PUBLIC_BASE}/${scenario.folder}`;
  const [eventsText, resultText, svgText, linkText] = await Promise.all([
    fetch(`${base}/events_log.jsonl`).then((r) => {
      if (!r.ok) throw new Error(`events_log.jsonl: ${r.status}`);
      return r.text();
    }),
    fetch(`${base}/result.json`).then((r) => {
      if (!r.ok) throw new Error(`result.json: ${r.status}`);
      return r.text();
    }),
    fetch(`${base}/circuit.svg`).then((r) => {
      if (!r.ok) throw new Error(`circuit.svg: ${r.status}`);
      return r.text();
    }),
    fetch(`${base}/neuronpedia_link.txt`)
      .then((r) => (r.ok ? r.text() : ''))
      .catch(() => ''),
  ]);

  const events = parseJsonl(eventsText);
  const result = JSON.parse(resultText) as OracleResultPayload;
  // hallucination result.json doesn't include `task`; set it so the
  // result card picks the right (hallucination vs spurious) layout.
  if (!result.task) result.task = scenario.task;
  // Hoist URL from the standalone link file when result.json's
  // graphUrl is empty.
  if (!result.graphUrl && linkText) {
    result.graphUrl = parseNeuronpediaLink(linkText);
  }
  return { events, result, circuitSvg: svgText };
}
