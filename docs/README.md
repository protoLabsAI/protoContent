# Documentation

studio-brand docs follow the [Diátaxis](https://diataxis.fr) framework — four kinds of documentation, each serving a different need.

| You want to… | Read |
|---|---|
| **Learn** by following a guided first run | [Tutorials](tutorials/) |
| **Accomplish** a specific task | [How-to guides](how-to/) |
| **Look up** the exact rules, fields, endpoints | [Reference](reference/) |
| **Understand** *why* the brand and the system are shaped this way | [Explanation](explanation/) |

## Start here

| Audience | Start at |
|---|---|
| **Partner or contributor**, brand new | [Tutorials → Your first on-brand draft](tutorials/your-first-on-brand-draft.md) |
| **Already in**, drafting / scheduling / shipping content | [How-to](how-to/) |
| **Looking up a fact** (principle ID, surface name, endpoint shape) | [Reference](reference/) |
| **Need the rationale** for a brand decision | [Explanation](explanation/) → especially [the story](explanation/story.md) and [voice lineage](explanation/voice-lineage.md) |
| **Auditing an architecture choice** | [Decisions](decisions/) — numbered ADRs |
| **Studying the codebase** | [Reference → Architecture](reference/architecture.md) |

## Index

### Tutorials (learning-oriented)
- [Your first on-brand draft](tutorials/your-first-on-brand-draft.md) — pull voice context, draft, capture. 15 minutes end-to-end.

### How-to guides (problem-oriented)
- [Run the stack](how-to/run-the-stack.md) — boot Payload, seed, verify endpoints.
- [Add a voice spec](how-to/add-a-voice-spec.md) — principles, lexicon, style rules, surfaces.
- [Use the MCP tools](how-to/use-the-mcp-tools.md) — from Claude Code.
- [Set up Postiz](how-to/setup-postiz.md) — connect social accounts to self-hosted Postiz + wire it into the pipeline.
- [Prep a podcast](how-to/prep-a-podcast.md) — voice-aligned talking-points template.

### Reference (information-oriented)
- [Foundation](reference/foundation.md) — the brand source-of-truth in prose. Wordmark, tagline, purpose, audience, positioning, personality, voice principles V1–V9, north-stars P1–P8, tone spectrum, lexicon, style rules, operating guidelines.
- [Voice playbook](reference/voice-playbook.md) — per-surface drafting templates with on/off-voice examples.
- [Visual identity](reference/visual-identity.md) — logos, color palette, typography, usage rules.
- [Products](reference/products.md) — naming conventions + inventory of substrates, experiments, agents.
- [Architecture](reference/architecture.md) — layering rationale + the schemas → specs → Payload pattern.

### Explanation (understanding-oriented)
- [Story](explanation/story.md) — the bet, the cast, the opposition, the arc. The generation-side counterpart to the foundation. Read this before drafting anything narrative.
- [Voice lineage](explanation/voice-lineage.md) — what the voice inherits from pre-rebrand work, what it drops.
- [Content strategy](explanation/content-strategy.md) — channels, pillars, cadence, pipeline; why we ship where we ship.
- [Portfolio](explanation/portfolio.md) — what we own across studio repos, the six-substrate map.

### Decisions (ADRs)
- [0001 — Payload CMS + TS consolidation](decisions/0001-payload-cms-and-ts-consolidation.md)
- [0002 — Studio stack in homelab-iac (proposed)](decisions/0002-studio-stack-payload-postiz-in-homelab.md)

### Other
- [Archive](archive/) — historical snapshots: voice audit, source signals, pre-rebrand essays.
- [Assets](assets/) — brand assets (logos, icons).
- [External](external/) — source-of-truth drafts for surfaces we sync to (e.g., the GH org README).
