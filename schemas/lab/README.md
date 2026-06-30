# Lab schemas

The public data surface for the lab's **two inference nodes** — **protoLab** (the heavy rig: 2× Blackwell, vLLM/FP8) and **ava** (one A6000, llama.cpp/GGUF). Both are daily-driver substrates; `model-card.node` records which one serves a variant. The lab is a **pure data feed**: it emits numbers + methodology + reproduce commands. protoContent owns everything visible — design, copy, voice, the collections, the storage, and the `/lab` rendering. These schemas are the contract the lab's JSON conforms to.

**Numbers are comparable within a node, not across** — the two nodes use different engines, quants, judges, and trial counts. The board and chart mark the node and say so; never imply a head-to-head across nodes (the lab's own "a benchmark is not a workload" rule). Live data lives in the node repos: `protoLabsAI/protoLab` (`evals/baselines/`) and `protoLabsAI/avaLab` (`experiments/`). Pull from there — never transcribe from issue prose.

See [issue #368](https://github.com/protoLabsAI/protoContent/issues/368) for the ownership split and acceptance criteria.

## Schemas

| Schema | Notes |
| --- | --- |
| [`model-card.schema.json`](model-card.schema.json) | One served/evaluated model **variant** (a quant is its own card). `node` (ava/protolab), `tier`, `base`, `quant`, `vram_gb`, `tok_s`, `flags[]`. The points on the quality-vs-VRAM chart. |
| [`suite.schema.json`](suite.schema.json) | A benchmark suite — `claw-eval`, function-calling, code. Carries the `metric` + `direction` so the board knows which way is better. |
| [`benchmark-result.schema.json`](benchmark-result.schema.json) | One measured `(model, suite)` cell. `value`, `n_trials`, `conditions`, and the honesty contract — every cell carries `run_url` + `command`. |
| [`experiment.schema.json`](experiment.schema.json) | One experiment — `question` → `method` → `result_summary` → **`what_didnt_work`** + `reproduce_cmd`. Renders at `/lab/experiments/[slug]`. |

## Relationships (by slug)

Specs reference each other by slug, mirrored as Payload relationships:

```
benchmark-result.model  → model-card.slug
benchmark-result.suite  → suite.slug
experiment.related_publication → publications.slug   (the editorial write-up)
experiment.hero_metric.benchmark_result → benchmark-result.id
```

## The honesty / reproducibility contract

The lab's differentiator vs the model-zoo aggregators is **honesty + reproducibility on a specific rig**, not breadth. Two schema commitments enforce it:

- Every charted **`benchmark-result`** should carry `run_url` + `command` — each board cell links to the run that produced it and the command that reproduces it.
- Every **`experiment`** carries `what_didnt_work`; `inconclusive` is a first-class `status`. We publish the dead ends.

This is why the signature viz is **quality-vs-VRAM** (`model-card.vram_gb` × a `claw-eval` `benchmark-result.value`) — "size is not destiny," measured, not asserted.

## Why `suite` is its own schema (issue #368 open question)

The issue asks whether `suite` definitions should extend the root [`benchmarks/`](../../benchmarks/) dir. They don't: `benchmarks/` holds **voice-quality** artifacts (a different axis). A lab `suite` is a model-capability eval. Keeping them separate avoids overloading one concept across two unrelated quality axes.

## Data flow

```
protoLabsAI/lab  evals/baselines/*.json + experiments/*/RESULTS.md
      │  (lab emits JSON validating against these schemas)
      ▼
specs/lab/**     committed instance data
      │  pnpm seed   (idempotent — upserts by slug / id)
      ▼
apps/payload/src/collections/{ModelCards,Suites,BenchmarkResults,Experiments}.ts
      ▼
/lab  leaderboard + quality-vs-VRAM chart   ·   /lab/experiments/[slug]
```

Status: **schemas only.** `specs/lab/`, the collections, the seed path, and the `/lab` routes are not built yet — see issue #368 for the remaining slices.
