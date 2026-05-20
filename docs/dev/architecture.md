# Architecture

studio-brand is a spec-driven monorepo. The voice (and eventually the rest of the brand and content systems) lives as JSON specs validated by JSON Schemas, served over an HTTP API by a small Python server, and consumed by harnesses, agents, and tools.

Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger). What we keep: schemas as source of truth, hand-written + draft-07; a CLI + server topology; benchmarks as drift detectors. What we change: language is Python (the workspace runs on `uv`), and we lead with an HTTP API instead of an MCP server (we'll add MCP as a shim when it's needed).

## Layers

```
┌────────────────────────────────────────────────────────────┐
│  Consumers                                                 │
│  benchmarks · harnesses · agents · CLIs · third-party      │
└──────────────────────┬─────────────────────────────────────┘
                       │  HTTP (default) — or direct Python import
┌──────────────────────▼─────────────────────────────────────┐
│  packages/voice-server  (FastAPI)                          │
│  Transport — wraps voice-core, exposes JSON + text/plain.  │
└──────────────────────┬─────────────────────────────────────┘
                       │
┌──────────────────────▼─────────────────────────────────────┐
│  packages/voice-core  (Python lib)                         │
│  Pydantic models · loader · renderers (system prompt, …)   │
└──────────────────────┬─────────────────────────────────────┘
                       │
┌──────────────────────▼─────────────────────────────────────┐
│  specs/  (concrete data — the actual voice)                │
│  principles.json · lexicon.json · surfaces/<id>.json       │
└──────────────────────┬─────────────────────────────────────┘
                       │  validated by
┌──────────────────────▼─────────────────────────────────────┐
│  schemas/  (JSON Schema draft-07 — source of truth)        │
│  principle · lexicon-entry · surface-template              │
└────────────────────────────────────────────────────────────┘
```

Read it bottom-up:

1. **`schemas/`** is the contract. Hand-written JSON Schemas. Language-agnostic. The canonical artifact a third party would pin against.
2. **`specs/`** is the data. Concrete instances of the schemas. The actual brand voice — V1–V8, the use/avoid lexicon, the per-surface templates.
3. **`packages/voice-core/`** is the Python view. Pydantic models mirror the schemas; the loader reads specs from disk; renderers compose them into useful formats (today: an LLM system prompt).
4. **`packages/voice-server/`** is the transport. FastAPI on top of voice-core. The HTTP API is what most consumers should talk to — it stays stable across implementation changes underneath.
5. **Consumers** — benchmarks, harnesses, agents, content drafting tools — call the HTTP API (or import voice-core directly when in-process). They never touch `specs/` or `schemas/` directly.

## Why HTTP for the transport

- **Language-agnostic.** Any benchmark runner, in any language, hits the same surface.
- **Hot-swappable voice configs.** Point the server at a different `STUDIO_BRAND_SPECS_ROOT` and harnesses see the new voice immediately. No consumer restarts.
- **Observability surface.** Wrap auth, logging, request tracing around one boundary instead of every consumer.
- **MCP shim later.** A FastAPI route can be re-exposed as an MCP tool without changing voice-core. Easier than the reverse.

## Why JSON Schema

- The protoLedger / decision-record / protoLabs pattern is JSON Schema draft-07 — staying consistent across the ecosystem matters more than minor draft-2020-12 conveniences.
- Pydantic v2 can validate JSON Schema natively if we ever want to flip the source-of-truth direction; today we keep schemas hand-written and mirror Pydantic models by hand because the volume is small and the diff is auditable.

## Modify-a-schema workflow

1. Edit the schema in `schemas/voice/*.schema.json`.
2. Update the corresponding Pydantic model in `packages/voice-core/src/voice_core/models.py` in the same commit.
3. Update existing specs in `specs/voice/` to match (add new required fields, etc.).
4. Run `uv run voice-validate specs/voice/*.json` to confirm.
5. Update the human-readable mirror in `docs/brand/` if affected.
6. Run the benchmark suite to detect drift on the consumer side.

## What's not built yet

- **Benchmarks runner.** Scaffold is in `benchmarks/`, but no runner ships a graded comparison yet. Coming once we have two surfaces and at least one consumer agent.
- **Additional renderers.** Today there's only `system_prompt`. A markdown/CLAUDE.md renderer is the obvious next one.
- **More surfaces.** Only `twitter-single` is migrated. The voice-playbook has ~10 — they're easy to port.
- **Auth, rate limits, observability.** Trivial when we need them; intentionally absent now.
- **MCP shim.** Layered on top of the FastAPI app when a consumer needs it.
