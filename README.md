# studio-brand

Brand and content system for **protoLabs.studio**.

> Local checkout path may be `studio-content/` (historical); the project name and GitHub repo are `studio-brand`.

Two arcs live here, on top of each other:

1. **The brand, written down.** Docs in `docs/brand/` and `docs/content/` — voice, positioning, products, voice playbook with per-surface templates. Human source-of-truth, but also derived back from the specs below.
2. **The brand, as code.** Schemas in `schemas/`, data in `specs/`, Python packages in `packages/`. A spec-driven system that turns the brand voice into something agents and tools consume programmatically — voice context as a system prompt, AI rewrite/generate/complete endpoints, a corpus that banks every draft for future fine-tuning.

Tagline: *We build systems that build themselves.* Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger).

## What's in here

| | | |
|---|---|---|
| [`schemas/`](schemas/) | JSON Schema (draft-07) | The contract — voice, notes, corpus shapes |
| [`specs/`](specs/) | Concrete data | 17 principles (9 voice V1–V9, 8 north-star P1–P8), 65 lexicon entries, 7 style rules, 11 surfaces (Twitter ×2, YouTube intro + outro, blog opening, release-notes, README hero, Discord, Reddit ×2, LinkedIn) |
| [`packages/voice-core/`](packages/voice-core/) | Python lib | Pydantic models + loader + renderers (system prompt, markdown) + `voice-validate` CLI |
| [`packages/voice-server/`](packages/voice-server/) | FastAPI | HTTP transport for voice — principles, lexicon, surfaces, composed context |
| [`packages/notes-server/`](packages/notes-server/) | FastAPI | Drafting surface — workspace + tabs + voice-aware AI endpoints (`/rewrite`, `/generate`, `/complete`) |
| [`packages/corpus-core/`](packages/corpus-core/) | Python lib | Training-data corpus — `CorpusEntry` model + JSONL appender bucketed by voice spec revision |
| [`packages/mcp-server/`](packages/mcp-server/) | MCP (stdio) | Claude Code / OpenCode plugin — exposes voice + corpus as MCP tools |
| [`corpus/`](corpus/) | JSONL captures | Where notes-server writes `ai-draft-human-edited` pairs. Data dir is git-ignored. |
| [`benchmarks/`](benchmarks/) | Drift detection | Scaffold + one example; runner not yet built |
| [`docs/brand/`](docs/brand/) | Human docs | Foundation, **story**, voice playbook, voice lineage, voice audit, products, source signals |
| [`docs/content/`](docs/content/) | Content strategy | Channels, pillars, cadence, pipeline sketch |
| [`docs/dev/architecture.md`](docs/dev/architecture.md) | Architecture | The layering rationale; read this first if you're new |
| [`docs/decisions/`](docs/decisions/) | ADRs | Architectural decision records (numbered) |
| [`docs/portfolio/`](docs/portfolio/) | Portfolio | The six-substrate overview — what we own and how it composes |
| [`handoffs/`](handoffs/) | Transition docs | Numbered handoff documents for picking up on another host |

## Layout

```
studio-brand/
├── schemas/                    JSON Schema (draft-07)
│   ├── voice/                  principle, lexicon-entry, surface-template, style-rule
│   ├── notes/                  tab, workspace
│   └── corpus/                 entry
├── specs/                      Concrete data
│   └── voice/                  principles.json, lexicon.json, style.json, surfaces/*.json
├── packages/                   uv workspace members
│   ├── voice-core/             Python lib
│   ├── voice-server/           HTTP transport for voice
│   ├── notes-server/           Drafting surface + AI endpoints
│   ├── corpus-core/            Corpus model + appender
│   └── mcp-server/             Claude Code / OpenCode MCP plugin (stdio)
├── corpus/                     Drafts (git-ignored) + example + capture target
├── benchmarks/                 Voice drift detection (scaffold)
├── docs/                       Brand, content strategy, dev architecture
├── handoffs/                   Numbered transition documents
├── .claude-plugin/             Plugin manifest (plugin.json)
├── .mcp.json                   Claude Code MCP server registration
├── CLAUDE.md                   Agent context (auto-loaded by Claude Code)
└── apps/                       Future internal scripts (empty)
```

## Quickstart

```bash
uv sync --all-packages

# 1. Validate the specs
uv run voice-validate specs/voice/principles.json
uv run voice-validate specs/voice/surfaces/twitter-single.json

# 2. Run tests
uv run --with pytest --with httpx pytest packages/        # 61 tests

# 3. Boot voice-server (default :8765)
uv run voice-server &

# Pull a composed system prompt for an LLM
curl 'http://127.0.0.1:8765/v1/voice/context?surface=release-notes'

# 4. Boot notes-server (default :8766)
export OPENAI_API_KEY=…                                    # LiteLLM key
uv run notes-server &

# Voice-aware rewrite
curl -s -X POST http://127.0.0.1:8766/v1/ai/rewrite \
  -H 'content-type: application/json' \
  -d '{
    "text": "We are SO excited to announce protoMaker 0.7!",
    "instruction": "Make it on-voice.",
    "surface": "twitter-single"
  }'
# → { output, model, surface, draft_id }
```

### Using from Claude Code (MCP)

This repo ships as a Claude Code plugin. Opening it auto-registers the MCP server (`.mcp.json`); any agent can then call:

- `mcp__studio_brand__voice_context(surface='release-notes')` → system prompt
- `mcp__studio_brand__voice_surfaces()` → discover what's available
- `mcp__studio_brand__corpus_capture(output=…, origin='ai-draft-human-edited', previous_output=…, …)` → bank training signal

See [`CLAUDE.md`](CLAUDE.md) for the agent-focused orientation and [`packages/mcp-server/README.md`](packages/mcp-server/README.md) for the full tool surface.

### The capture loop

Every AI rewrite/generate call returns a `draft_id`. Once a human edits and finalizes the content, post the final version to `/v1/notes/tabs/{id}/accept-ai-draft` with that `draft_id`. The server writes the pair as an `ai-draft-human-edited` entry to `corpus/data/<voice_spec_revision>/entries.jsonl` — banked training data for eventual distribution fine-tuning. See [`corpus/README.md`](corpus/README.md) for the rationale.

## Reading order for new contributors

1. **[`docs/brand/story.md`](docs/brand/story.md)** — the bet, the cast, the opposition, the arc. Why everything else exists.
2. **[`docs/portfolio/overview.md`](docs/portfolio/overview.md)** — the six-substrate map across all studio repos.
3. **[`docs/dev/architecture.md`](docs/dev/architecture.md)** — how the layers fit together inside this repo.
4. **[`docs/brand/foundation.md`](docs/brand/foundation.md)** — the brand commitments in prose (the rejection side).
5. **[`docs/brand/voice-lineage.md`](docs/brand/voice-lineage.md)** — where the voice comes from; the craft it keeps and the posture it drops.
6. **[`docs/brand/voice-playbook.md`](docs/brand/voice-playbook.md)** — per-surface templates.
7. **[`docs/decisions/`](docs/decisions/)** — numbered ADRs (the next big one is `0001-payload-cms-and-ts-consolidation.md`).
8. **[`packages/voice-core/README.md`](packages/voice-core/README.md)** + **[`packages/notes-server/README.md`](packages/notes-server/README.md)** — package-specific docs.
9. **[`handoffs/`](handoffs/)** — chronological transition snapshots.

## Tooling

- **Python** 3.12+ via [`uv`](https://docs.astral.sh/uv/)
- **OpenAI Python SDK** pointed at the LiteLLM gateway (`api.proto-labs.ai/v1`) for LLM ops
- Servers are Tailscale-protected — no auth on the HTTP surface
- JSON Schema **draft-07** (matches protoLedger / decision-record)

## Adding a new package

```bash
cd packages
uv init --package <name>
```

The workspace root picks it up via `members = ["packages/*", "apps/*"]` in `pyproject.toml`. Mirror the schemas → specs → core → server pattern for any new domain — see [`docs/dev/architecture.md`](docs/dev/architecture.md).
