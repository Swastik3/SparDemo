# Oracle Demo Outputs

Three oracle runs captured from the running backend (`http://localhost:5001`) via
WebSocket. Each subdirectory contains:

- `stream_log.txt` — human-readable stream of phase events as they arrived (what
  the frontend's progress panel sees).
- `events_log.jsonl` — one raw `oracle_event` payload per line.
- `events_log.json` — same events, pretty-printed array.
- `report.md` — the oracle's final prose report with header (prediction,
  score/spurious fraction, cost, etc.).
- `neuronpedia_link.txt` — graph URL on Neuronpedia (only populated for the
  hallucination run; the spurious-correlation flow runs in-process against the
  public S3 SAE bucket and doesn't register a remote graph by default).
- `circuit.svg` — circuit diagram rendered from the oracle's tool calls.
- `result.json` — the full `oracle_result` payload minus the SVG.

## Runs

### 1. `hallucination_michael_batkin/`
- **Task:** hallucination · **Model:** qwen3-4b
- **Prompt:** `"What sport does Michael Batkin play?"` (id: `sport-michael-batkin`)
- **Result:** HALLUCINATED, score 9/10, $0.0866

### 2. `spurious_nurse_professor/`
- **Task:** spurious-correlation · **Model:** gemma-2-2b (probe circuit)
- **Graph:** `bib_nurse_professor-neg_neg_1-biased.json` (the only bundled
  `bib_nurse_professor / neg_neg` graph)
- **Prompt actually analyzed by the oracle:** the computer-science professor
  text at index 0 of `neg_neg` (this is what's embedded in the bundled probe
  graph's `metadata.prompt`).
- **Note:** the originally requested "transnational business history" text
  lives at `neg_neg[4]` in `frontend/lib/prompts_large_spurious.json`, but the
  shipped `public/spurious_examples/` set only includes the index-0 graph for
  each `(dataset, group)` pair. Both texts are male/professor samples drawn
  from the same probe and demonstrate the same spurious-correlation pattern
  (male gender markers → professor classification). If a probe graph for the
  business-history text becomes available, drop it in
  `frontend/public/spurious_examples/` and re-run with
  `promptId=bib_nurse_professor-neg_neg_5-biased`.
- **Result:** spurious-dominant, 100% spurious fraction, $0.0918

### 3. `spurious_journalist_dietitian/`
- **Task:** spurious-correlation · **Model:** gemma-2-2b (probe circuit)
- **Graph:** `bib_journalist_dietitian-pos_pos_1-biased.json`
- **Prompt analyzed:** the dietitian text (Sarah / Academy of Nutrition and
  Dietetics / salubriousrd.com) — exact match to what was requested.
- **Result:** spurious-dominant, 100% spurious fraction, $0.1147

## How these were produced

`/Users/swastikagrawal/Documents/OracleDemo/run_oracle_demo.py` connects via
`python-socketio` to the Flask-SocketIO backend, sends the same `run_oracle`
payload the frontend's `InputForm` sends, and writes the captured events +
final result to this directory. Re-run with:

```bash
cd circuit-oracle-hallucination/circuit-oracle-dev
uv run python ../../run_oracle_demo.py
```
