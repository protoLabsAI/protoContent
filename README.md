# studio-brand

**The marketing hub + content pipeline for protoLabs.studio.** Payload CMS on Next.js. Brand voice, content strategy, and the idea → outline → blogpost pipeline all live here as one stack.

> Local checkout path may be `studio-content/` (historical); the project name and GitHub repo are `studio-brand`.

Three arcs:

1. **The brand, written down.** Docs in `docs/brand/` — voice, positioning, products, story, voice playbook. Human source-of-truth.
2. **The brand, as data.** Schemas in `schemas/`, concrete instances in `specs/`. The data contract — language-agnostic.
3. **The brand, as a running system.** Payload CMS in `apps/payload/` — the marketing site, the blog, and the content pipeline (idea → outline → draft → cuts → schedule → publish → engage → capture). Brand voice is a Payload collection. Content is a Payload collection. Everything queryable through one admin.

Tagline: *We build systems that build themselves.* Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger).

## Status

**Phase 1 scaffold landed 2026-05-20.** Repo just pivoted from Python (FastAPI + Pydantic + FastMCP) to TypeScript + Payload. Python preserved in [`legacy/`](legacy/) for reference but not active. See [`docs/decisions/0001-payload-cms-and-ts-consolidation.md`](docs/decisions/0001-payload-cms-and-ts-consolidation.md) for the full ADR — the **Revised implementation order** there is the live roadmap.

## What's in here

| | | |
|---|---|---|
| [`schemas/`](schemas/) | JSON Schema (draft-07) | The contract — voice, notes, corpus shapes. Language-agnostic. |
| [`specs/`](specs/) | Concrete data | 17 principles (9 voice V1–V9, 8 north-star P1–P8), 65 lexicon entries, 7 style rules, 11 surfaces. Seed source for the Payload collections. |
| [`apps/payload/`](apps/payload/) | Payload CMS + Next.js | The marketing hub. Active substrate. |
| [`legacy/`](legacy/) | Retired Python implementation | voice-core / voice-server / notes-server / corpus-core / mcp-server. 61 tests passing at retirement. Preserved for reference. |
| [`corpus/`](corpus/) | Training-data JSONL | Where `ai-draft-human-edited` pairs land. Data dir git-ignored. |
| [`benchmarks/`](benchmarks/) | Drift detection | Scaffold + one example; runner not yet built. |
| [`docs/brand/`](docs/brand/) | Brand docs | Foundation, **story**, voice playbook, voice lineage, voice audit, products, source signals. |
| [`docs/content/`](docs/content/) | Content strategy | Channels, pillars, cadence, pipeline sketch. |
| [`docs/portfolio/`](docs/portfolio/) | Portfolio | The six-substrate overview — what we own and how it composes. |
| [`docs/dev/`](docs/dev/) | Architecture | Layering rationale + Diátaxis-style dev docs. |
| [`docs/decisions/`](docs/decisions/) | ADRs | Architectural decision records (numbered). |
| [`docs/external/`](docs/external/) | Sync targets | Source-of-truth drafts for external surfaces (e.g. the GH org README). |
| [`handoffs/`](handoffs/) | Transition docs | Numbered handoff documents for picking up on another host. |
| [`.claude-plugin/`](.claude-plugin/) | Plugin manifest | Claude Code plugin metadata. |
| [`.mcp.json`](.mcp.json) | MCP registration | **Currently points at the Python MCP server in `legacy/`.** Will repoint when the TS MCP server lands (ADR 0001 Phase 7). |

## Layout

```
studio-brand/
├── apps/
│   └── payload/                  Payload CMS + Next.js — the active marketing hub
│       ├── src/
│       │   ├── payload.config.ts
│       │   └── collections/      VoicePrinciples, LexiconEntries, StyleRules,
│       │                          SurfaceTemplates, CorpusEntries
│       └── package.json
├── schemas/                      JSON Schema (draft-07) — the contract
├── specs/                        Concrete data — seeds for the collections
├── corpus/                       Training data (data/ is git-ignored)
├── benchmarks/                   Voice drift detection (scaffold)
├── docs/                         Brand, content, portfolio, decisions, dev
├── handoffs/                     Numbered transition snapshots
├── legacy/                       Retired Python implementation (reference only)
│   ├── packages/                 voice-core, voice-server, notes-server,
│   │                              corpus-core, mcp-server
│   ├── pyproject.toml
│   └── uv.lock
├── .claude-plugin/
├── .mcp.json
├── CLAUDE.md                     Agent context (auto-loaded by Claude Code)
├── package.json                  pnpm workspace root
└── pnpm-workspace.yaml
```

## Quickstart

```bash
# Install (when ready)
pnpm install

# Run the Payload app (admin at http://localhost:3000/admin)
pnpm dev

# Run tests across all workspace packages
pnpm test

# Typecheck
pnpm typecheck
```

Requires **Node.js 22+** and **pnpm 9+**.

`apps/payload/.env.example` documents the required environment (PAYLOAD_SECRET, DATABASE_URI, OPENAI_API_KEY, etc.). Copy to `.env.local` before first run.

## Reading order for new contributors

1. **[`docs/brand/story.md`](docs/brand/story.md)** — the bet, the cast, the opposition, the arc. Why everything else exists.
2. **[`docs/portfolio/overview.md`](docs/portfolio/overview.md)** — the six-substrate map across all studio repos.
3. **[`docs/decisions/0001-payload-cms-and-ts-consolidation.md`](docs/decisions/0001-payload-cms-and-ts-consolidation.md)** — why we pivoted, what's coming next.
4. **[`docs/brand/foundation.md`](docs/brand/foundation.md)** — the brand commitments in prose (the rejection side).
5. **[`docs/brand/voice-lineage.md`](docs/brand/voice-lineage.md)** — where the voice comes from; the craft it keeps and the posture it drops.
6. **[`docs/brand/voice-playbook.md`](docs/brand/voice-playbook.md)** — per-surface templates.
7. **[`apps/payload/README.md`](apps/payload/README.md)** — the Payload app structure + setup.
8. **[`docs/dev/architecture.md`](docs/dev/architecture.md)** — the language-agnostic data contract still applies.
9. **[`handoffs/`](handoffs/)** — chronological transition snapshots.

## Tooling

- **Node.js 22+** via **pnpm**
- **Payload CMS 3.x** on **Next.js 15**
- **SQLite** for dev, **Postgres** for prod (via homelab-iac)
- **LiteLLM gateway** (`api.proto-labs.ai/v1`) for LLM ops via OpenAI-compatible client
- Servers Tailscale-protected — no auth on the HTTP surface for internal calls
- JSON Schema **draft-07** for the data contract (matches protoLedger / decision-record)

## Adding a new package

```bash
mkdir -p packages/<name>
# Author package.json + tsconfig.json + src/
```

The workspace root picks it up via `pnpm-workspace.yaml`. Convention is `@protolabsai/<name>` for the package name.

## Pivot history

- **v0.2 (2026-05-20)** — pivoted to Payload + TypeScript. Python moved to `legacy/`. This is the active state.
- **v0.1 (2026-05-19 → 2026-05-20)** — Python implementation: uv workspace, FastAPI servers, Pydantic models, FastMCP. 61 tests passing at retirement. See [`legacy/README.md`](legacy/README.md).
