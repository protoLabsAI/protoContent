# Reference

Information-oriented. Exact rules, fields, endpoints, schemas. Look something up and leave — these documents aren't designed to be read end-to-end.

If you want a guided walkthrough, see [Tutorials](../tutorials/). If you want the *why* behind a rule, see [Explanation](../explanation/).

## Brand contract

- **[Foundation](foundation.md)** — the brand source-of-truth in prose. Wordmark, tagline, purpose, audience filter, positioning, personality, voice principles V1–V9, north-stars P1–P8, tone spectrum, lexicon, style rules, operating guidelines, rejection list.
- **[Voice playbook](voice-playbook.md)** — per-surface drafting templates with on/off-voice examples and diagnoses.
- **[Visual identity](visual-identity.md)** — logos, color palette, typography, usage rules.
- **[Brand video](brand-video.md)** — the *protoLabs bookends v1* intro/outro recipe: routing, the Edge Sweep + bumper fade, motion tokens, frame quantization, reduced-motion cuts, and capture rules.
- **[Products](products.md)** — naming conventions and the inventory of substrates, experiments, agents.

## System contract

- **[Architecture](architecture.md)** — the layering: JSON Schemas → JSON specs → Payload collections → HTTP/MCP. Why this shape, what's where.

## The data layer

The JSON Schemas are at the repo root, not in this docs tree:

- [`/schemas/voice/`](../../schemas/voice/) — principle, lexicon-entry, surface-template, style-rule (draft-07)
- [`/schemas/corpus/entry.schema.json`](../../schemas/corpus/entry.schema.json) — training-data shape
- [`/schemas/notes/`](../../schemas/notes/) — legacy notes workspace (replaced by Payload's content pipeline collections)

The concrete specs (the actual voice data) are at [`/specs/voice/`](../../specs/voice/).

The Payload collections (which mirror the schemas) are at [`/apps/payload/src/collections/`](../../apps/payload/src/collections/).
