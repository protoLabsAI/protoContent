# 0001 — Payload CMS as the marketing/blog substrate; consolidate Python → TypeScript

**Status:** Accepted (executing — Phase 1 scaffold landed 2026-05-20)
**Date:** 2026-05-20
**Decider:** Josh
**Drafter:** agent, brand session

## Update 2026-05-20 — phasing accelerated

Original plan called for a graceful 8-phase migration with Python parallel-running until corpus-core ported. **Revised: hard cutover.** Per Josh: "ditch python now."

What actually happened in the same session:
- All Python packages moved to `legacy/packages/` (preserved, not active).
- `pyproject.toml`, `uv.lock`, `.python-version` moved to `legacy/`.
- Workspace root rewritten as a pnpm workspace (`package.json` + `pnpm-workspace.yaml`).
- `apps/payload/` scaffolded — `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example`, `payload.config.ts`, and 5 collections mirroring `schemas/voice/*` + `schemas/corpus/*`.
- Tests (61 passing) retired — they live with the Python code in `legacy/`.
- The brand specs (`schemas/`, `specs/`, `corpus/`, `benchmarks/`) and all docs remain at the repo root, unchanged. They're the language-agnostic contract.

The 8-phase implementation order below is now mostly history; the *new* phase order is in the "Revised implementation order" section at the bottom.

## Context

The studio's repos run on three languages right now:

| Repo | Language(s) |
|---|---|
| `protoMaker` | TypeScript |
| `protoLedger` | TypeScript |
| `mythxengine-sdk` | Rust + Python (SDK only) |
| `protoLab` | Python |
| `pwnDeck` (formerly `protoPen`) | Python |
| `homelab-iac` | YAML / shell |
| **`studio-brand`** (this repo) | **Python** |

Python is the dominant language for ML/research workloads (`protoLab`, `pwnDeck`); TypeScript is the dominant language for studio-product infrastructure (`protoMaker`, `protoLedger`). `studio-brand` is currently the only studio-product repo on Python — it's the odd one out among the *infrastructure* substrates.

Additionally, the studio currently has **no owned marketing site or blog**. `protolabs.studio` is the brand domain but doesn't host content beyond what `protoMaker` ships at the same URL. We rely on Substack for long-form writing — i.e., we don't own the substrate the bet (P7 patterns over products + the story doc) most depends on.

We need:

1. **An owned marketing site + blog backend.** Currently nothing exists; this contradicts the whole owned-stack thesis.
2. **Tappable pipelines and hooks for agents** to push drafts, fetch voice context, capture corpus entries, and trigger publishing flows — without us building a CMS from scratch.
3. **A reduced surface area of language/runtime sprawl** across the studio. Sharing libs between repos requires bridging when one is Python and the others are TypeScript.

## Decision

**Stand up a Payload CMS app in the homelab stack** as the marketing/blog substrate, and **convert `studio-brand`'s Python libs + servers to TypeScript** to consolidate with Payload, `protoMaker`, and `protoLedger`.

### Why Payload CMS

- **Self-hostable**, Node.js / TypeScript. Fits the owned-stack thesis directly.
- **Headless** — REST + GraphQL APIs plus admin UI for free.
- **First-class hooks** (`beforeChange`, `afterChange`, `beforeOperation`, etc.) make agent automation native, not bolted on.
- **Plugin + extension** model is TypeScript-native; voice-core / corpus-core become Payload plugins instead of sidecar services.
- **We don't have to write a CMS.** We just configure one.

### Why TypeScript consolidation

- **Shareable libs** across studio-brand, Payload, `protoMaker`, `protoLedger`. The schemas in `schemas/voice/` already mirror the `protoLedger` Zod pattern — extending that all the way is the natural move.
- **One MCP SDK** (TypeScript) across studio servers; today we have Python FastMCP in `studio-brand` and TypeScript MCP in `protoLedger` / `protoMaker`.
- **Removes the Python↔TS bridging tax** in agent tools.
- **Aligns runtimes** with the rest of the studio's product infrastructure. (Python stays in `protoLab` / `pwnDeck` where the ML/research dependency surface justifies it.)

## Migration scope

### Packages to convert

| Current (Python) | Target (TypeScript) | Notes |
|---|---|---|
| `voice-core` (Pydantic, loader, renderers) | `@protolabsai/voice-core` | Zod schemas mirror `schemas/voice/`; loader reads `specs/voice/`. Same shape as `protoLedger`'s `server/src/schemas/`. |
| `voice-server` (FastAPI) | `@protolabsai/voice-server` *or* a Payload plugin | If we keep a separate server, Express/Fastify/Hono. If Payload is the consumer, a plugin is cleaner. |
| `notes-server` (FastAPI + workspace + AI rewrite) | `@protolabsai/notes-server` *or* Payload collections + hooks | The workspace + tab model maps naturally to Payload collections. `/ai/rewrite|generate|complete` become Payload route plugins. |
| `corpus-core` (`CorpusEntry`, JSONL appender) | `@protolabsai/corpus-core` | Trivial port; small package. |
| `studio-brand-mcp` (FastMCP) | `@protolabsai/studio-brand-mcp` | TypeScript MCP SDK is the same shape we use in `protoLedger`. |

### What stays as-is

- **JSON Schemas** in `schemas/` — language-agnostic, already draft-07. No change.
- **Concrete specs** in `specs/voice/` — JSON files; loaders just need TypeScript readers.
- **`benchmarks/`** layout — unchanged.
- **All `docs/` content** — markdown; unchanged.
- **`corpus/`** layout + `.gitignore` rules — unchanged.

### Payload setup

- **Where it lives**: TBD — either co-located in `studio-brand/site/` or a new `protoLabsAI/protolabs-studio-site` repo. Decision deferred to implementation start.
- **Collections** to define (initial pass): `posts`, `releases`, `breakdowns`, `voice-principles`, `lexicon-entries`, `surface-templates`, `corpus-entries`.
- **Hooks** for: corpus capture on post-publish, voice-context fetching on draft creation, Langfuse tracing on every AI-assisted draft.
- **Front-end**: open question — Next.js vs Astro vs Payload's built-in. Lean: Next.js (already familiar across the studio; integrates with Payload via official adapter).
- **Deployment**: new `stacks/site/` in `homelab-iac`, serving `protolabs.studio` directly.

## Tradeoffs

- **Sunk cost on the Python work.** The existing Python system passes 61 tests; rewriting in TypeScript means re-passing them. Mitigated by: the schemas + specs + tests are language-agnostic templates — the *shape* of the work is already done.
- **TypeScript MCP server reimplementation** is non-trivial. FastMCP → `@modelcontextprotocol/sdk` is a real port, not a transliteration. Mitigated by: `protoLedger` already has a working TS MCP server we can copy the shape from.
- **uv workspace → pnpm workspace.** Ruff → Biome. Pytest → Vitest. All standard moves; minor friction.
- **Cutover risk.** Existing studio-brand consumers (the brand MCP server in particular) need a clean handoff. Mitigated by: not many consumers exist yet — the system is young enough that the migration is low-risk.

## Implementation order

Phased so we can stop after any phase and still have a working system.

1. **Stand up Payload locally + add `stacks/site/` to homelab-iac.** Empty Payload, deployed but unused. Confirms the deployment story.
2. **Define Payload collections** that mirror the existing `schemas/voice/` shapes. JSON Schema → Zod + Payload collection config.
3. **Port `voice-core` to TypeScript.** Smallest dependency surface; biggest cohesion win once done.
4. **Port `voice-server`** — either standalone (`@protolabsai/voice-server`) or absorbed into Payload as a plugin. Pick at implementation start based on which feels cleaner once Payload is up.
5. **Port `corpus-core` + `notes-server`.** Workspace + AI endpoints; pairs well together.
6. **Port `studio-brand-mcp`** to TypeScript. Last because it depends on the others.
7. **Build the marketing site front-end** on top of Payload.
8. **Decommission the Python packages** — move to `legacy/` or archive in-place under a feature flag.

We do not have to land all phases in one stretch. Phase 1 alone is a win; we can ship the marketing site as a static Payload-backed thing before porting any libs.

## Open questions (resolved during the 2026-05-20 execution)

- ~~Co-located in `studio-brand` or new repo `protolabs-studio-site`?~~ **Co-located.** `apps/payload/` lives here. Studio-brand IS the marketing hub.
- ~~Marketing front-end framework~~ — **Next.js.** Payload 3.x runs natively on Next.js; this is the smallest-friction choice.
- ~~Python parallel-running window~~ — **No window.** Hard cutover. Python in `legacy/`, not active.
- ~~Whether `notes-server`'s `/ai/*` routes belong in Payload as route plugins or stay as a sibling Node service.~~ **Payload route plugins.** Custom endpoints inside Payload using its `endpoints` config. Cleaner; one process; native hook chain.

## Revised implementation order

1. **Phase 1 — Scaffold (DONE 2026-05-20).** `apps/payload/` exists with config + 5 collections. Repo is now a pnpm workspace. Python in `legacy/`.
2. **Phase 2 — `pnpm install` + first boot.** Confirms the dependency tree resolves; brings up the admin UI at `/admin`.
3. **Phase 3 — Seed scripts.** Read `specs/voice/*.json` + `specs/voice/surfaces/*.json` + `corpus/*.jsonl` at first boot, populate the collections. Round-trip the existing voice config into Payload.
4. **Phase 4 — Voice endpoint plugins.** Payload custom endpoints replicate `voice-server`'s `/v1/voice/{principles,lexicon,surfaces,context,config}`. Composed-context renderer ports from `voice_core/renderers/system_prompt.py` to TypeScript.
5. **Phase 5 — Content pipeline collections.** Ideas, Outlines, Drafts, Cuts, Publications, Calendar. The data shape of the content factory.
6. **Phase 6 — AI endpoints + capture hooks.** `/v1/ai/{rewrite,generate,complete}` as Payload endpoints calling LiteLLM. Hooks on Drafts → Publications → CorpusEntries (the capture pipeline).
7. **Phase 7 — MCP server.** TypeScript MCP server (`@modelcontextprotocol/sdk`) replacing `legacy/packages/mcp-server`. Same 6 tools, native runtime.
8. **Phase 8 — Marketing site frontend.** Next.js routes consuming the Payload API. Posts, breakdowns, the public-facing brand pages.
9. **Phase 9 — Retroactive content absorption.** Backfill existing essays + Substack posts + drafts into Publications with staggered backdates (option b). Drip-feed scheduler activates.
10. **Phase 10 — Deploy to homelab.** Per [ADR 0002](./0002-studio-stack-payload-postiz-in-homelab.md), this lands as `stacks/studio/` (not `stacks/site/`) and bundles Payload + Postiz + Postgres + Caddy in one stack. `protolabs.studio` cuts over to the new system.

We can stop after any phase and the system is still useful. Phase 2 alone gives us a running Payload instance. Phase 3 makes the existing voice data live in admin. Phase 4 closes voice-server's loop. Phase 6 closes notes-server's loop. Phase 9 starts shipping content.

## Consequences for the brand

The brand's substrate moves from Python to TypeScript+Payload. The *content* of the bet (story.md, foundation.md, voice principles, north-stars, lexicon, surfaces) is unchanged. The voice-as-code system gets a new home; consumers call HTTP/MCP endpoints with the same contracts (rewritten in TS).

The blog being self-hosted is a direct expression of the through-line (own the stack). Owning the marketing-site substrate closes the last open spot in the substrate stack — at which point we have **seven** substrates, not six. `docs/brand/story.md` and `docs/portfolio/overview.md` will be updated when Phase 8 lands.

## Ledger entries linking here

- [`docs/brand/story.md`](../brand/story.md) decision ledger entry D5 references this ADR; D6 (this session) notes the acceleration.
- Foundation changelog v3.10 (forthcoming on next foundation edit) will note the substrate-count and language-stack change.
