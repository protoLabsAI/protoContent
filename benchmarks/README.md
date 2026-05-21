# Benchmarks

Canonical prompts we run against the voice + content systems to catch regressions as the schemas, specs, and renderers evolve.

_(No graded benchmarks committed yet — the runner is unscoped. Today this directory is scaffold + an example showing the layout.)_

## Layout

Each benchmark lives in its own directory:

```
benchmarks/<name>/
├── prompt.md      # the exact ask + voice surface to use + what "good output" looks like
├── reference/     # a baseline artifact snapshot from a canonical run
└── run.sh         # one-shot runner that fires the benchmark and writes an output/ dir
```

`reference/` is a known-good output (or the rubric describing what one would look like). Diffs against it across runs are how we spot voice drift.

## How a typical benchmark runs

1. The runner pulls the voice context from `voice-server` for the relevant surface — e.g. `GET /v1/voice/context?surface=twitter-single`.
2. It injects that as the system prompt to an LLM client.
3. It sends the canonical user prompt from `prompt.md`.
4. It writes the model's output to `output/<timestamp>.md`.
5. A grader (rubric or another LLM) compares to `reference/`.

For now, only steps 1–4 are sketched. Grading is an open question — see `docs/reference/architecture.md` for what's not built yet.

## Adding a benchmark

1. `mkdir benchmarks/<name>`
2. Write `prompt.md` — be specific about the surface, the ask, and the pass criteria.
3. Run once manually, save the output as `reference/baseline.md`.
4. Add `run.sh` that re-runs and diffs against the reference.
5. Land in a PR with the reasoning for why this is a useful drift detector.

## Voice drift — the failure modes we're trying to detect

- A spec edit changes the system prompt in a way that pushes outputs *away* from on-voice examples.
- A renderer change drops a section silently.
- A model change (we'll bump model versions; outputs shift).
- A schema change loses information when the renderer no longer reads a field.

The reference outputs are what tells us any of the above happened.
