# legacy/ — retired Python implementation

This directory preserves the Python implementation of studio-brand for historical reference. **None of this is active.** The active marketing hub + content pipeline is the Payload app at [`../apps/payload/`](../apps/payload/).

## Why it's here

The studio's marketing hub + brand voice tooling started as a Python monorepo (uv workspace, FastAPI servers, Pydantic models, FastMCP). It worked — 61 tests passing at the time of retirement. But Python was the studio's only runtime island; everything else (`protoMaker`, `protoLedger`) is TypeScript, and `mythxengine-sdk` is Rust + a Python SDK.

When we needed an owned marketing site, the natural move was to consolidate the brand stack onto Payload CMS + TypeScript — getting the marketing site + content pipeline + voice tooling on one runtime, in the same shape as the rest of studio-product infrastructure.

See [`docs/decisions/0001-payload-cms-and-ts-consolidation.md`](../docs/decisions/0001-payload-cms-and-ts-consolidation.md) for the full ADR.

## What's in here

| Path | What it was |
|---|---|
| `packages/voice-core/` | Pydantic models + loader + renderers + `voice-validate` CLI |
| `packages/voice-server/` | FastAPI HTTP transport — `/v1/voice/{principles,lexicon,surfaces,context,config}` |
| `packages/notes-server/` | FastAPI workspace + AI `/rewrite|generate|complete` + corpus capture |
| `packages/corpus-core/` | `CorpusEntry` Pydantic + JSONL appender |
| `packages/mcp-server/` | FastMCP stdio MCP server (6 tools) |
| `pyproject.toml` | uv workspace root |
| `uv.lock` | uv lockfile |
| `.python-version` | Python 3.12 baseline |

## How to read this (if you're curious)

The Pydantic models in `packages/voice-core/src/voice_core/models.py` are the cleanest expression of what each schema looks like in code. The FastAPI routes in `packages/voice-server/src/voice_server/routes/voice.py` and `packages/notes-server/src/notes_server/routes/{ai,notes}.py` show what the HTTP API looked like.

The Payload collections in [`../apps/payload/src/collections/`](../apps/payload/src/collections/) are the TypeScript-native equivalents.

## How to run this (you probably shouldn't)

If you really need to bring the Python stack back up for some reason — e.g., comparing behavior, or extracting a feature we haven't ported yet:

```bash
cd legacy
uv sync --all-packages
uv run --with pytest --with httpx pytest packages/
# 61 tests should still pass (as of move-date 2026-05-20)
uv run voice-server   # :8765
uv run notes-server   # :8766
```

It works in isolation but isn't wired into the active studio. Tests reference paths like `../specs/voice/` which still resolve correctly relative to the repo root.

## What's NOT moved here

- `schemas/` — JSON Schemas remain at the repo root; they're language-agnostic.
- `specs/` — concrete voice/lexicon/style/surface data remains at root.
- `corpus/` — corpus data remains at root.
- `benchmarks/` — benchmarks scaffold remains at root.
- `docs/` — all documentation remains at root.

The data layer (schemas + specs) is the contract; both Python and Payload read it.
