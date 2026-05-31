# How-to: Intake a blog idea from GitHub (and close the loop)

GitHub issues are *an intake channel* for blog ideas — one feeder alongside the [miner](mine-content-ideas.md) and [gap-research](deep-research.md). They are **not the source of truth.** The pipeline is: `Idea → Outline → Draft → Cut → Publication`, and it lives in Payload. An idea that exists only as a GitHub issue is a proposal, not a pipeline item. Promoting it means creating the Payload records, then closing the issue.

**The convention.** Open a blog proposal as an issue labeled `documentation`, titled `Blog post: "…"`, with a pitch, a suggested outline, and source material. When a draft begins, promote it into the pipeline and **close the loop** on the issue — a comment that says it's accepted, plus a close. The issue stops being a place state accumulates; it becomes a pointer to the live record.

## The chain

```
GitHub issue          Payload (source of truth)
(intake channel)  ─→   Idea ──→ Outline ──→ Draft ──→ Cut ──→ Publication
                       (intake marked here)
```

A draft links to its idea *through an outline* — there is no direct draft→idea field. `outlines.idea_id` points at the idea; `drafts.outline_id` points at the outline. So promoting an issue means creating an Idea, then an Outline, then attaching the Draft to the Outline.

Mark the intake **on the Idea**, not in a comment:

- `source` — human-readable, e.g. `GitHub issue protoContent#68 (intake channel)`.
- `intake_key` — the dedup key, `github:protoContent#68`. Guard re-runs on this so one issue is never promoted twice.
- `idea_status` — `promoted` once it has an outline.

## Promote (manual backfill, today)

There's no script for this yet; it's a manual backfill against the prod DB. The miner path has scripts — this one doesn't (see [What's missing](#whats-missing)).

Backfill goes through the `studio-postgres` container's `psql`, not the Payload local API. The local API can't help here: `@payload-config` is a build-time alias that doesn't resolve from a standalone script in the prod image, so `getPayload()` won't boot outside Next.

Payload splits arrays and relationships into side tables, so one logical "idea" touches several:

| Table | Holds | Notes |
|---|---|---|
| `ideas` | the row | `source`, `intake_key`, `summary`, `idea_status='promoted'` |
| `ideas_tags` | the `tags` array | `_order, _parent_id, id, tag`; `id` is a varchar PK — use `gen_random_uuid()::text` |
| `ideas_rels` | `candidate_surfaces` (hasMany) | `"order", parent_id, path='candidate_surfaces', surface_templates_id`; `blog-opening` is surface_templates id **1** |
| `outlines` | the outline | NOT NULL `thesis, opening_move, closing_turn, primary_surface_id`; `idea_id` → the idea; `outline_status='locked'` once drafting starts. Pull thesis + beats from the issue's suggested outline |
| `outlines_beats` | the `beats` array | same `_order/_parent_id/id` shape as `ideas_tags` |
| `drafts` | relink | `UPDATE drafts SET outline_id=<outline> WHERE id=<draft>` |

Thread the ids through one `WITH`-CTE chain (`INSERT … RETURNING id` → dependent inserts → the final draft `UPDATE`). The one gotcha that bites:

```sql
-- Guard idempotency in the SHELL, by pre-checking the intake_key count:
--   SELECT count(*) FROM ideas WHERE intake_key='github:protoContent#68';
-- Do NOT guard with `WHERE NOT EXISTS` inside the CTE — a zero-row outline CTE
-- makes `(SELECT id FROM new_outline)` resolve to NULL and the final UPDATE
-- would null out the draft's outline_id.
```

## Close the loop

Once the records exist, the issue's job is done. Comment that it's accepted, then close it:

```bash
gh issue close <n> --reason completed --comment "**Accepted into the content pipeline.** \
This issue was an intake channel — the proposal now lives in Payload as a full \
Idea → Outline → Draft chain: Idea <i> · Outline <o> · Draft <d> \
(https://protolabs.studio/admin/collections/drafts/<d>)."
```

Carry the Idea/Outline/Draft ids and the admin link in the comment so anyone on the issue can reach the live record. Tracking continues in Payload from there (outline → review → cut → publish).

## Worked example

Issues #68 and #63, promoted 2026-05-30:

| Issue | Idea | Outline | Draft |
|---|---|---|---|
| #68 — *Docs that can't drift* | 122 `promoted` | 1 `locked` | 4 `draft` |
| #63 — *CoreML isn't always faster* | 123 `promoted` | 2 `locked` | 5 `draft` |

Both Ideas carry `intake_key=github:protoContent#<n>` and the `blog-opening` candidate surface; both issues were closed with an acceptance comment.

## What's missing

No automation yet. The honest version would add a `source_issue` field (or reuse `intake_key`) and a sync workflow that reads `documentation`-labeled issues, upserts the Idea, and writes the back-link — so this stops being a hand-run SQL backfill. Until then: promote by hand, guard on `intake_key`, close the loop.
