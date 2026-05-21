# Architecture

studio-brand is a spec-driven monorepo. The voice (and eventually the rest of the brand and content systems) lives as JSON specs validated by JSON Schemas, served over an HTTP API by a small Python server, and consumed by harnesses, agents, and tools.

Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger). What we keep: schemas as source of truth, hand-written + draft-07; a CLI + server topology; benchmarks as drift detectors. What we change: language is Python (the workspace runs on `uv`), and we lead with an HTTP API instead of an MCP server (we'll add MCP as a shim when it's needed).

## Layers

```
┌──────────────────────────────────────────────────────────────────────────┐
│  Consumers                                                               │
│  Claude Code · OpenCode · benchmarks · harnesses · agents · CLIs · UIs   │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │   stdio (MCP)   |   HTTP   |   in-process import
                       │
   ┌───────────────────┼───────────────────────────────┐
   │                   │                               │
┌──▼─────────────┐  ┌──▼──────────────────┐  ┌─────────▼─────────────────┐
│  mcp-server    │  │  voice-server       │  │  notes-server             │
│  (stdio MCP)   │  │  (FastAPI HTTP)     │  │  (FastAPI HTTP)           │
│  voice + corpus│  │  voice config       │  │  workspace + AI rewrite/  │
│  as MCP tools  │  │                     │  │  generate/complete +      │
│                │  │                     │  │  accept-ai-draft capture  │
└────────┬───────┘  └─────────┬───────────┘  └────────────┬──────────────┘
         │                    │                           │
         │   ┌────────────────┘                           │
         │   │            ┌───────────────────────────────┘
         │   │            │                          (calls OpenAI SDK →
         ▼   ▼            ▼                            LiteLLM gateway
┌─────────────────────────────────────────┐            for LLM ops)
│  packages/voice-core   (Python lib)     │            ┌──────────────────┐
│  Pydantic models · loader · renderers   │            │  corpus-core     │
└──────────────────┬──────────────────────┘            │  (Python lib)    │
                   │                                   │  CorpusEntry +   │
                   │                                   │  JSONL appender  │
                   │            ┌──────────────────────┴──────────────────┘
                   ▼            ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  specs/  (concrete data)                                                 │
│  voice/principles.json · voice/lexicon.json · voice/surfaces/<id>        │
│  corpus/data/<voice_spec_revision>/entries.jsonl (git-ignored, written   │
│  by mcp-server and notes-server)                                         │
│  corpus/drafts/workspace.json (git-ignored, written by notes-server)     │
└──────────────────────┬───────────────────────────────────────────────────┘
                       │  validated by
┌──────────────────────▼───────────────────────────────────────────────────┐
│  schemas/  (JSON Schema draft-07 — source of truth)                      │
│  voice/{principle, lexicon-entry, surface-template}                      │
│  notes/{tab, workspace}                                                  │
│  corpus/entry                                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

Read it bottom-up:

1. **`schemas/`** is the contract. Hand-written JSON Schemas. Language-agnostic. The canonical artifact a third party would pin against.
2. **`specs/`** is the data. Concrete instances of the schemas. The actual brand voice — V1–V9, the use/avoid lexicon, the per-surface templates. Also where the notes-server writes its workspace JSON (under `corpus/drafts/`, git-ignored).
3. **`packages/voice-core/`** is the Python view of voice config. Pydantic models mirror the schemas; the loader reads specs from disk; renderers compose into LLM system prompts and human-readable markdown.
4. **`packages/voice-server/`** is the HTTP transport for voice config. Most consumers should talk to this; it stays stable across implementation changes underneath.
5. **`packages/notes-server/`** is the drafting surface. Tab-based workspace + voice-aware AI rewrite endpoint. Imports voice-core in-process (no HTTP hop to voice-server). LLM ops call OpenAI Python SDK → LiteLLM gateway. Adapted from the protoMaker notes panel pattern; key change: tabs declare `surface` and AI calls auto-pull the right voice context (no persona keyword matching).
6. **`packages/mcp-server/`** is the Claude Code / OpenCode plugin. Stdio MCP server that exposes voice + corpus as tools. In-process via voice-core and corpus-core — no separate server processes needed. AI ops are deliberately NOT exposed here; agents fetch voice_context and call their own LLM (see `packages/mcp-server/README.md` for the rationale).
7. **Consumers** — Claude Code agents, OpenCode agents, benchmarks, harnesses, drafting tools, future UIs — call the MCP tools (stdio), HTTP APIs, or import voice-core directly when in-process. They never touch `specs/` or `schemas/` directly.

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

## Corpus — training data for future fine-tuning

A parallel concern to the voice config: **bank every piece of on-brand output we produce, so a future fine-tune has training signal**. Direction informed by the rosmine.ai DFT thesis (distribution fine-tuning matches the *distribution* of human outputs, killing the per-sample tells SFT produces).

```
corpus/
├── example.jsonl       (tracked — format demo)
└── data/               (git-ignored — actual captured entries)
    └── <run-id>/entries.jsonl

schemas/corpus/
└── entry.schema.json   (the format)
```

Each entry carries `prompt`, `output`, `surface`, `origin` (human-written / ai-draft / ai-draft-human-edited / published), and optional `outline`, `target_length_tokens`, `em_dash_allowed`, `previous_output` (for preference pairs), `voice_spec_revision` (the commit short-hash of the voice specs in force when the entry was produced).

**Today: just the schema.** The capture surface is unbuilt — see `corpus/README.md` §"Capturing entries" for the open questions. The point of landing the schema now is that we know what to capture as soon as a producer exists.

## What's not built yet

- **Benchmarks runner.** Scaffold is in `benchmarks/`, but no runner ships a graded comparison yet. Coming once we have two surfaces and at least one consumer agent.
- **Remaining surfaces.** 6 of ~10 surfaces from the voice-playbook are now in specs (twitter-single, twitter-thread, release-notes, youtube-intro, blog-opening, readme-hero). Still to port: youtube-outro, discord-announcement, reddit-comment, reddit-submission, linkedin.
- **Streaming responses** on notes-server. Plain JSON today; SSE is the obvious upgrade if/when a UI needs token-by-token rendering.
- **Persistent pending-drafts stash.** In-memory today; SQLite or Redis when a UI starts generating volume.
- **Auth, rate limits, observability.** Servers are Tailscale-protected; explicit auth is out of scope until a public surface exists.
- **MCP shim.** Layered on top of the FastAPI app when a consumer needs it.
