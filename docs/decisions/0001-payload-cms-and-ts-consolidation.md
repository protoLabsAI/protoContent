# 0001 — Payload CMS as the marketing/blog substrate; consolidate Python → TypeScript

**Status:** Accepted
**Date:** 2026-05-20
**Decider:** Josh
**Drafter:** agent, brand session

## Context

The studio's repos run on three languages right now:

| Repo | Language(s) |
|---|---|
| `protoMaker` | TypeScript |
| `protoLedger` | TypeScript |
| `mythxengine-sdk` | Rust + Python (SDK only) |
| `protoLab` | Python |
| `protoPen` | Python |
| `homelab-iac` | YAML / shell |
| **`studio-brand`** (this repo) | **Python** |

Python is the dominant language for ML/research workloads (`protoLab`, `protoPen`); TypeScript is the dominant language for studio-product infrastructure (`protoMaker`, `protoLedger`). `studio-brand` is currently the only studio-product repo on Python — it's the odd one out among the *infrastructure* substrates.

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
- **Aligns runtimes** with the rest of the studio's product infrastructure. (Python stays in `protoLab` / `protoPen` where the ML/research dependency surface justifies it.)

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

## Open questions

- **Co-located in `studio-brand` or new repo `protolabs-studio-site`?** Lean: co-located while it's small; split when there's a real reason. Decision deferred to phase 1.
- **Marketing front-end framework**: Next.js (familiar, integrates well) vs Astro (better for content-heavy sites) vs Payload's built-in. Decision deferred to phase 7.
- **Python parallel-running window**: do we keep the Python packages working while the TS port catches up (graceful), or hard-cutover when TS reaches parity (faster, riskier)? Lean: parallel-running until corpus-core, hard-cutover after.
- **Whether `notes-server`'s `/ai/*` routes belong in Payload as route plugins or stay as a sibling Node service.** Cleaner if absorbed; depends on Payload's request lifecycle.

## Consequences for the brand

The brand's substrate moves from Python to TypeScript+Payload. The *content* of the bet (story.md, foundation.md, voice principles, north-stars, lexicon, surfaces) is unchanged. The voice-as-code system gets a new home; agents still call HTTP/MCP endpoints with the same contracts.

The blog being self-hosted is a direct expression of the through-line (own the stack). Owning the marketing-site substrate closes the last open spot in the substrate stack — at which point we have **seven** substrates, not six. The story.md and portfolio overview will be updated when the migration completes its first phase.

## Ledger entries linking here

- [`docs/brand/story.md`](../brand/story.md) decision ledger entry D5 references this ADR.
- Foundation changelog v3.10 (forthcoming on next foundation edit) will note the substrate count moving from 6 → 7.
