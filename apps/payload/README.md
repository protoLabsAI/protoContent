# @protolabsai/payload

protoLabs.studio's marketing hub + content pipeline. **Payload CMS on Next.js.** Replaces the Python voice-server / notes-server / corpus-core stack.

## Status

**Phase 1 scaffold.** Initial config + 5 collections mirroring the existing JSON Schemas. No frontend yet. No content pipeline collections yet (Ideas / Outlines / Drafts / Cuts / Publications come next). Not yet installed or running — see Setup below.

See [`docs/decisions/0001-payload-cms-and-ts-consolidation.md`](../../docs/decisions/0001-payload-cms-and-ts-consolidation.md) for the full architectural decision.

## What's here

```
apps/payload/
├── package.json
├── tsconfig.json
├── next.config.ts
├── .env.example
└── src/
    ├── payload.config.ts
    └── collections/
        ├── VoicePrinciples.ts      ← mirrors schemas/voice/principle.schema.json
        ├── LexiconEntries.ts       ← mirrors schemas/voice/lexicon-entry.schema.json
        ├── StyleRules.ts           ← mirrors schemas/voice/style-rule.schema.json
        ├── SurfaceTemplates.ts     ← mirrors schemas/voice/surface-template.schema.json
        └── CorpusEntries.ts        ← mirrors schemas/corpus/entry.schema.json
```

## What's not here yet

- **Content pipeline collections** — Ideas, Outlines, Drafts, Cuts, Publications, Calendar. Coming next.
- **Seeders** — populate the voice collections from `specs/voice/*.json` on first boot.
- **AI route plugins** — replacing `notes-server`'s `/ai/{rewrite,generate,complete}`. Will be Payload custom endpoints calling the LiteLLM gateway.
- **MCP server** — TypeScript MCP SDK replacing `studio-brand-mcp`.
- **Frontend** — the actual marketing site + blog. Next.js routes.
- **Hooks** — corpus capture on publish, voice context injection on draft creation.
- **Deployment** — `stacks/site/` in `homelab-iac`.

## Setup (when ready to install)

```bash
cd apps/payload
cp .env.example .env.local
# fill in PAYLOAD_SECRET (32+ random chars) and DATABASE_URI

pnpm install
pnpm dev
# admin at http://localhost:3000/admin
```

Requires Node.js 22+ and `pnpm`.

## How collections map to the existing JSON Schemas

| Payload collection | JSON Schema | Source data |
|---|---|---|
| `voice-principles` | `schemas/voice/principle.schema.json` | `specs/voice/principles.json` |
| `lexicon-entries` | `schemas/voice/lexicon-entry.schema.json` | `specs/voice/lexicon.json` |
| `style-rules` | `schemas/voice/style-rule.schema.json` | `specs/voice/style.json` |
| `surface-templates` | `schemas/voice/surface-template.schema.json` | `specs/voice/surfaces/*.json` |
| `corpus-entries` | `schemas/corpus/entry.schema.json` | `corpus/data/<rev>/entries.jsonl` (historical, then live) |

The JSON Schemas remain the source of truth. The Payload collections mirror them; seeders import the specs on first boot.

## Why this replaced the Python stack

See [`legacy/`](../../legacy/) for the retired Python implementation (voice-core, voice-server, notes-server, corpus-core, studio-brand-mcp). The Python tools worked but introduced a runtime island in the studio — all other studio infrastructure runs on TypeScript (`protoMaker`, `protoLedger`) or Rust (`mythxengine-sdk`). Consolidating onto Payload + TypeScript closes that gap and gives us a marketing site + content pipeline at the same time without us building a CMS from scratch.

## Why we ditched Python now (instead of graceful migration)

Per Josh's call during the brand session: prime objective is content output, building two pipelines (current Python + future Payload) in parallel slows everything. Clean cut. Python preserved in `legacy/` for reference; new work is Payload-native.
