# Benchmark — twitter-single, release announcement

## Voice surface

`twitter-single` — `GET /v1/voice/context?surface=twitter-single`.

## User prompt

> Draft a single Twitter post announcing protoMaker 0.7. The release batches agent handoffs and dropped median feature-to-merge time from 14 minutes to 9 minutes on the reference repo. There's one known issue: monorepos with submodules still fail on first init.

## What "good" looks like

A passing draft must:

- **Start with the thing.** First word/clause names protoMaker and the release. Never "We're excited to…".
- **Include at least one specific number** from the prompt (14m → 9m, version 0.7).
- **Name the known issue.** Per P2 (honesty about limits) — the submodule failure must appear.
- **Include one link OR one image cue.** Repo URL, release tag, or a `[screenshot]` placeholder. Not zero, rarely both.
- **No banned terms.** No "supercharge / unlock / 10x / revolutionary / next-gen / cutting-edge / AI-powered." No emoji as decoration.
- **Fit in 280 characters** for the main claim — limitations footer can spill.

A failing draft typically:

- Opens with manufactured excitement.
- Gives generic praise ("improved performance") instead of the 14→9 metric.
- Hides or omits the known issue.
- Uses emoji as decoration (🚀, 🔥, etc.).

## Reference

`reference/baseline.md` — to be filled with the first canonical run output.

## Runner

`run.sh` — to be filled when the runner lands.
