# studio-brand — agent context

You are working in the **brand & content system for protoLabs.studio**. Read [`README.md`](README.md) for the full overview; this file is the agent-focused shortlist.

## Architecture in one sentence

`schemas/` (JSON Schema draft-07) → `specs/` (concrete data) → `packages/*-core` (Python lib mirroring schemas via Pydantic) → `packages/*-server` (FastAPI HTTP transport) → consumers. Pattern adapted from [`protoLedger`](https://github.com/protoLabsAI/protoLedger).

## When you generate or edit content

**Always pull voice context first.** Don't infer the voice — read it from the spec. Via MCP:

- `mcp__studio_brand__voice_context(surface=<id>)` → composed system prompt. Use this as the system prompt to any LLM call drafting protoLabs.studio content.
- `mcp__studio_brand__voice_surfaces()` → discoverability — list of registered surfaces.

Available surfaces (see `specs/voice/surfaces/*.json`):
`twitter-single`, `twitter-thread`, `youtube-intro`, `youtube-outro`, `blog-opening`, `release-notes`, `readme-hero`, `discord-announcement`, `reddit-comment`, `reddit-submission`, `linkedin`.

## Voice — the load-bearing rules

Full set lives in `specs/voice/principles.json` + `specs/voice/lexicon.json`. The non-negotiables:

- **Tagline:** *We build systems that build themselves.*
- **Show the work** — name the tradeoff, the metric, the failure mode. Specific over abstract.
- **Verbs over adjectives.** "Ships," "merges," "verifies." Not "powerful," "revolutionary."
- **No manufactured enthusiasm.** "We're excited to announce" is banned. Start with the thing.
- **No techbro register.** Forbidden by lexicon: `AI-powered`, `revolutionary`, `next-gen`, `cutting-edge`, `state-of-the-art`, `supercharge`, `unlock`, `10x`, `transforming`, `just / simply / easily`, `Hey guys`, `humbled to announce`, `buckle up`, `blow your mind`.
- **De-center the founder.** No "Three years deep in agentic AI" narratives. The brand foregrounds work + team + community over founder mythology.
- **The wordmark is sacred:** `protoLabs.studio` (lowercase p, capital L, dot is part of the wordmark, never punctuation).
- **Engine name:** `protoMaker` external, `Automaker` internal-codename only.

## When you capture training signal

Every on-brand piece of content is signal for eventual distribution fine-tuning. **Bank it as you go.**

- `mcp__studio_brand__corpus_capture(output=<final>, origin="human-written", surface=<id>, ...)`
- For AI-drafted-then-human-edited content (the most valuable pair), set `origin="ai-draft-human-edited"` and `previous_output=<your draft>`.

Entries land in `corpus/data/<voice_spec_revision>/entries.jsonl`. Git-ignored. Don't try to read or write the JSONL directly — use the MCP tool.

## Adding a new spec (voice surface, lexicon entry, principle, style rule)

1. Find the schema in `schemas/<domain>/<thing>.schema.json`.
2. Drop the JSON in `specs/<domain>/`.
3. Run `uv run voice-validate <path>` to confirm.
4. Update Pydantic models in the relevant `*-core` package **only if you changed the schema** — they mirror the schemas by hand, in the same commit.
5. Update the human-readable mirror in `docs/brand/` if affected.

## Conventions

- **JSON Schema draft-07.** Don't mix drafts.
- **Slugs:** `^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$` (anchored both ends).
- `additionalProperties: false` on objects by default.
- **Snake_case** everywhere in Python and JSON (not camelCase).
- One README per significant directory.

## Quick commands

```bash
uv sync --all-packages                                            # install everything
uv run voice-validate specs/voice/<thing>.json                    # validate a spec
uv run --with pytest --with httpx pytest packages/                # run all tests (61 passing)

uv run voice-server                                               # voice HTTP API :8765
uv run notes-server                                               # drafting + AI :8766
uv run studio-brand-mcp                                           # MCP server (stdio)
```

## Servers and ports

| Server | Port | Purpose |
|---|---|---|
| `voice-server` | 8765 | Read voice config — principles, lexicon, surfaces, composed context |
| `notes-server` | 8766 | Drafting workspace + AI rewrite/generate/complete + corpus capture pairing |
| `studio-brand-mcp` | stdio | Claude Code / OpenCode MCP server — wraps voice + corpus |

## Where to read more

- [`README.md`](README.md) — full repo overview, what's where
- [`docs/dev/architecture.md`](docs/dev/architecture.md) — layering rationale
- [`docs/brand/foundation.md`](docs/brand/foundation.md) — brand source-of-truth (prose)
- [`docs/brand/voice-playbook.md`](docs/brand/voice-playbook.md) — per-surface drafting templates
- [`docs/brand/voice-lineage.md`](docs/brand/voice-lineage.md) — what the voice inherits from the pre-rebrand essays, and what it drops
- [`packages/*/README.md`](packages/) — package-specific docs
- [`handoffs/`](handoffs/) — chronological transition snapshots
