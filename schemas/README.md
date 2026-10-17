# Schemas

JSON Schema (draft-07) definitions for the data emitted and consumed by the studio-brand pipeline. These are the **source of truth** for the data model; the Pydantic models in `packages/voice-core/src/voice_core/models.py` mirror them by hand.

The schemas live here so that any consumer — Python, TypeScript, an OpenCode agent, an MCP client, a benchmark runner — validates against the same contract.

## Voice

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`voice/principle.schema.json`](voice/principle.schema.json) | `specs/voice/principles.json` (array) | Brand foundation §6 + §10 → manually curated |
| [`voice/lexicon-entry.schema.json`](voice/lexicon-entry.schema.json) | `specs/voice/lexicon.json` (array) | Brand foundation §8 → manually curated |
| [`voice/surface-template.schema.json`](voice/surface-template.schema.json) | `specs/voice/surfaces/<id>.json` (one per surface) | Voice playbook §3 → manually curated |

## Corpus

Training data shape — separate concern from voice config. See [`corpus/README.md`](corpus/README.md) for the rationale (we bank now so we can fine-tune later — DFT direction).

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`corpus/entry.schema.json`](corpus/entry.schema.json) | `corpus/data/<run>/entries.jsonl` (git-ignored) | TBD — capture pipeline not yet built |

## Notes

The drafting surface — work-in-progress content paired with voice surfaces. Adapted from the protoMaker notes panel pattern (markdown content, snake_case, surface-binding instead of personas). See [`notes/README.md`](notes/README.md).

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`notes/tab.schema.json`](notes/tab.schema.json) | One tab inside the workspace JSON | `notes-server` |
| [`notes/workspace.schema.json`](notes/workspace.schema.json) | `corpus/drafts/workspace.json` (git-ignored) | `notes-server` |

## Lab

The public data surface for protoLab (substrate #2 — the heavy rig). The lab is a pure data feed; protoContent owns rendering, copy, and the `/lab` site. See [`lab/README.md`](lab/README.md) and [issue #368](https://github.com/protoLabsAI/protoContent/issues/368).

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`lab/model-card.schema.json`](lab/model-card.schema.json) | `specs/lab/model-cards/<slug>.json` | protoLabsAI/lab (data only) |
| [`lab/suite.schema.json`](lab/suite.schema.json) | `specs/lab/suites/<slug>.json` | protoLabsAI/lab (data only) |
| [`lab/benchmark-result.schema.json`](lab/benchmark-result.schema.json) | `specs/lab/benchmark-results/<id>.json` | protoLabsAI/lab (data only) |
| [`lab/experiment.schema.json`](lab/experiment.schema.json) | `specs/lab/experiments/<slug>.json` | protoLabsAI/lab (data only) |

## Media

The archive of approved campaign media — files as release assets (`media/<slug>`), a committed catalog as the index. Written by `protoLabsAI/campaign-plugin` through batched PRs. See [`media/README.md`](media/README.md) and [ADR 0009](../docs/decisions/0009-media-archive-release-assets-and-catalog.md).

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`media/catalog.schema.json`](media/catalog.schema.json) | `specs/media/catalog/<slug>.json` (one per campaign) | protoLabsAI/campaign-plugin (data only, via PR) |

## Conventions

- **Draft-07.** Studio-wide convention. Don't mix drafts within a project.
- **`additionalProperties: false`** on objects unless we have a real reason to allow extras. Strictness > flexibility for hand-curated specs.
- **`$id` URLs** point at the GitHub canonical location, even if the file is never fetched from there. The URL is the identifier, not the fetch path.
- **Slugs** are kebab-case, `^[a-z0-9][a-z0-9-]{0,62}[a-z0-9]$`. Anchor the regex on both ends to forbid leading/trailing hyphens.
- **Mirror in markdown.** Every spec has a human-readable counterpart in `docs/reference/*.md`. When they diverge, the spec is authoritative; the markdown is regenerated or hand-updated to match.

## Validating a spec

```bash
uv run python -m voice_core.validate specs/voice/principles.json
```

(The CLI lives in `packages/voice-core/`. See its README for details.)

## When to bump a schema

- **Add an optional field** → no version bump; existing instances stay valid.
- **Add a required field, change an enum, rename a property** → breaking change. Update all existing specs in the same commit, and search consumers for the old shape.

There's no `schema_version` field today — the schemas are small enough that "the commit hash is the version" suffices. Add one if/when external consumers start pinning.
