# How-to: Add a voice spec

You want to add a new voice principle, lexicon entry, style rule, or surface template. Four flavors — same shape of work.

## Choose the right spec type

| You want to… | Add to |
|---|---|
| Add a sentence-level voice rule (V) or a brand commitment (P) | `specs/voice/principles.json` |
| Ban or prefer a word/phrase | `specs/voice/lexicon.json` |
| Add a mechanical style rule (Oxford comma, em dash usage) or a pattern ban | `specs/voice/style.json` |
| Add a new content surface (Twitter post variant, blog opening, etc.) | `specs/voice/surfaces/<id>.json` |

The JSON Schema for each lives in [`schemas/voice/`](../../schemas/voice/) and is the source of truth for the field set.

## Adding a principle

1. Open `specs/voice/principles.json`.
2. Add an object:
   ```json
   {
     "id": "V10",
     "slug": "name-the-failure-mode",
     "title": "Name the failure mode",
     "kind": "voice",
     "body": "When a piece of content describes a result, name the closest thing that broke. Trust is built by visible failure handling.",
     "status": "locked"
   }
   ```
   `kind: "voice"` for sentence-level voice principles (`V*`). `kind: "north-star"` for brand commitments (`P*`).
3. Validate locally (the JSON Schema enforces fields + slug pattern + status enum):
   ```bash
   # When voice-validate ports to TS (Phase 8) this becomes pnpm; for now:
   cd legacy
   uv run voice-validate ../specs/voice/principles.json
   ```
4. Re-seed Payload:
   ```bash
   cd apps/payload
   pnpm seed
   ```
5. Update the prose mirror at [`docs/reference/foundation.md`](../reference/foundation.md) §6 (voice) or §10 (north-star).
6. Update the [`docs/reference/foundation.md`](../reference/foundation.md) changelog with a one-line entry.

## Adding a lexicon entry

1. Open `specs/voice/lexicon.json`.
2. Add an object:
   ```json
   { "rule": "avoid", "term": "leverage AI", "replacement": "use the actual mechanism", "rationale": "Generic. Names a verb without naming the thing.", "category": "marketing-jargon" }
   ```
   `rule` is `"use"` or `"avoid"`. `category` is free-form — `marketing-jargon`, `hype`, `filler`, `youtube-cliche`, `explainer-preface`, etc.
3. Validate:
   ```bash
   cd legacy && uv run voice-validate ../specs/voice/lexicon.json
   ```
4. Re-seed: `pnpm seed`.
5. Update the prose mirror in [`docs/reference/foundation.md`](../reference/foundation.md) §8 if the entry is load-bearing enough to deserve a callout.

## Adding a style rule

1. Open `specs/voice/style.json`.
2. Add:
   ```json
   {
     "id": "number-style-extended",
     "title": "Versioned numbers with metric prefixes",
     "kind": "mechanics",
     "rule": "Spell out one through nine; numerals for 10+. Version numbers always numerals (0.7, 14m, 1.2.3).",
     "status": "locked"
   }
   ```
   `kind` is `"mechanics"` (positive rule) or `"pattern-ban"` (forbidden pattern).
3. Validate, re-seed, mirror in `foundation.md` §8.

## Adding a surface template

The most involved of the four. A surface is a content type with its own rules, skeleton, and examples.

1. Create `specs/voice/surfaces/<id>.json` (e.g. `linkedin-newsletter.json`):
   ```json
   {
     "id": "linkedin-newsletter",
     "name": "LinkedIn — newsletter post",
     "channel": "linkedin",
     "role": "Substantive long-form for LinkedIn's newsletter feature. Use only when the content is genuinely worth the LinkedIn audience's time.",
     "tone_register": "Operator, generous",
     "length": "800-1500 words",
     "rules": [
       "Same voice rules as a blog post — no LinkedIn-flavored rewriting.",
       "No 'humbled to share' openers.",
       "Open with a specific moment, not a tease."
     ],
     "skeleton": "[Specific moment or claim — 2-3 sentences]\n[Thesis — one sentence]\n[Body — 3-5 sections, each ~200 words]\n[Closing turn — one sentence + link out]",
     "examples": {
       "on_voice": ["..."],
       "off_voice": [{ "text": "...", "diagnosis": "..." }]
     },
     "status": "draft"
   }
   ```
2. Validate:
   ```bash
   cd legacy && uv run voice-validate ../specs/voice/surfaces/linkedin-newsletter.json
   ```
3. Re-seed Payload. The surface is auto-discovered by the seed (which globs `specs/voice/surfaces/*.json`).
4. Update the prose mirror in [`docs/reference/voice-playbook.md`](../reference/voice-playbook.md) §3 — add the surface to the index and write its template.

## How the seed handles upserts

Idempotent. Re-running matches existing records by stable identifier:

| Spec type | Match field |
|---|---|
| principles | `id` (e.g. `V1`, `P7`) |
| lexicon | `rule` + `term` (composite) |
| style | `id` (e.g. `oxford-comma`) |
| surfaces | `id` (e.g. `twitter-single`) |

If a field changes, the seed updates the existing record. If a record is removed from the JSON, the seed does **not** delete it from Payload — you have to delete from the admin UI manually. (Future enhancement: a `--prune` flag.)

> **`pnpm seed` here is the local DB.** To make the change live in **prod**, you also have to seed the prod DB after the image rebuilds — see **[Seed the voice DB](seed-the-voice-db.md)** for the full local + prod loop and how to verify it landed.

## Where the data lives at runtime

After seeding, the data is in Payload's database (`apps/payload/payload.db` for SQLite dev). It's accessible via:

- **The admin UI** at `http://localhost:3000/admin`
- **The REST API**: `/api/voice-principles`, `/api/lexicon-entries`, `/api/style-rules`, `/api/surface-templates`
- **The composed voice endpoint**: `/api/voice/context?surface=<id>`
- **The MCP server** (see [use-the-mcp-tools.md](use-the-mcp-tools.md))

The JSON specs at `specs/voice/` remain the source-of-truth — Payload mirrors them.
