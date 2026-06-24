# 0007 — Content versioning + the backup posture for the content machine

**Status:** Accepted (versioning shipped; backups pre-existing)
**Date:** 2026-06-24
**Decider:** Josh
**Drafter:** agent, robustness session
**Relates to:** [recover-content.md](../how-to/recover-content.md) (the operator recipe) · [ADR 0002](0002-studio-stack-payload-postiz-in-homelab.md) (homelab deploy) · [ADR 0003](0003-deploy-v0-1-and-postiz-integration.md)

## Context

We're starting to run the studio as our content machine — drafting, editing, and publishing real posts through the Idea → Outline → Draft → Cuts → Publication pipeline. A re-seed once overwrote a published post's body (a shorter human edit that lived only in the DB); it was recoverable only because a copy happened to be banked in `corpus-entries`. That exposed the gap: content had **no per-save history and no admin-level recovery**, and the seed could clobber DB-only edits.

What already existed: a nightly `pg_dump` of every studio DB to a mirrored backup drive (`homelab-iac/scripts/backup-databases.sh` — 30-day retention, mount-guard, min-size checks, secondary-disk sync). Catastrophic recovery was covered; granular recovery and edit-safety were not.

## Decision

Three layers, lightest-first:

1. **Version history on every content collection.** `versions: { maxPerDoc: 100 }` on Ideas, Outlines, Drafts, Cuts, Publications, CorpusEntries. Every save snapshots to a `_<collection>_v` table; restore any prior version from the admin Versions tab. (Migration `20260624_055424_content_versions`.)

2. **Versions, not drafts.** Each collection already carries its own editorial status field (`pub_status`, `draft_status`, …). Payload's drafts workflow adds a *second* `_status` and changes how `find()` resolves docs — risking the live site's rendering, for a workflow we don't need yet. Version *history* is purely additive: zero change to the publish flow or `find()`. Drafts can layer on later as a deliberate change if we want edit-preview-publish.

3. **The seed is not the source of truth for published content.** The content seed only *creates* missing records; it never overwrites an existing body. The DB (edited in the admin) is authoritative. To re-seed fresh content, delete the record first.

The nightly mirrored backups stay as the catastrophic-recovery floor — no new backup system; the existing one is already robust.

## Consequences

- Content edits are recoverable from the admin without DB surgery; the exact failure that lost the blog can't recur silently.
- The live site renders identically — versioning is additive (new `_v` tables, no `_status`, no `find()` change), and the migration applies on the next container start (Dockerfile `payload migrate && pnpm start`).
- Version history is not retroactive: it starts from the first save after 2026-06-24.
- **Known follow-up:** the repo's migration-snapshot baseline is drifted (only `initial.json` is tracked), so `migrate:create` re-emits already-applied changes. Future content-schema migrations need the generated SQL trimmed to the real diff until the snapshot is repaired. Tracked on bead `studio-3g9`.

## Rejected

- **The drafts workflow now** — dual-status confusion + `find()` risk to the live site; deferred.
- **A second/duplicate backup system** — the existing nightly mirrored backups already cover it (mount-guard, min-size checks, 30-day retention, secondary-disk sync); a parallel one would be redundant.
