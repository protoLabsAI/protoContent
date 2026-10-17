# 0009 — Approved campaign media: files as release assets, a committed catalog as the index

**Status:** Proposed (awaiting Josh)
**Date:** 2026-10-16
**Decider:** Josh
**Drafter:** agent, campaign-plugin library session
**Relates to:** [ADR 0007](0007-content-versioning-and-backups.md) (the backup posture) · [`schemas/lab/`](../../schemas/lab/README.md) (the precedent: a data feed owned by another repo) · `protoLabsAI/campaign-plugin` v0.5.0 (`archive.py`)

## Context

Content generation is ramping up: the brandLaunch agent's Campaign Studio plugin records and cuts launch media (2K clips, GIFs, montages, cards), and the operator approves what ships in its gallery. Approved media lived only on one desktop's disk, in a gallery that had grown to ~840 assets / ~1 GB, mostly intermediates. The plugin is getting a retention pass that prunes intermediates; **approved** media must instead outlive any one machine and be findable from the marketing hub.

Three questions: where the bytes go, where the index goes, and how the index lands on a `main` that takes changes only through PRs (required `check` + `changeset-check`, no direct pushes — PROTO.md "Git flow").

## Decision

1. **Files → GitHub release assets on this repo**, one release per campaign, tag `media/<slug>`. Created on first use with `make_latest: false` (it can't displace a package release; no workflow fires on a `media/*` tag — `release.yml` matches `v*` only). Asset names are content-addressed (`<sha256[:12]>-<file name>`): the same bytes upload once. Video never enters git history.
2. **Index → `specs/media/catalog/<slug>.json`**, validating against `schemas/media/catalog.schema.json` (draft-07, `additionalProperties: false`, snake_case, the studio slug pattern). One entry per approved asset — id, title, lane, kind, width/height/duration, size, sha256, approved_at, review_note, release asset URL, source campaign. Append/update only.
3. **Batched PRs, merged by a human.** The plugin keeps **one open PR per campaign** (branch `media-catalog/<slug>`) and adds each batch of approvals as a commit; a new PR opens only after the previous one merged. The plugin never merges. A specs-only change passes `check` and `changeset-check` (no publishable package changes).
4. **Ownership like `lab/`:** the plugin owns the writes (data only); protoContent owns everything visible built on it later.

## Consequences

- Approved media survives a desktop wipe or a retention pass, versioned with the repo and behind its access control.
- The catalog is reviewable in PRs: Josh sees exactly what was approved and when.
- **A merged catalog PR doesn't rebuild the Payload image.** `payload-image.yml` builds on `specs/**` pushes to `main` but excludes `!specs/media/**`, since nothing in the image reads the catalog. If the site ever seeds from `specs/media`, drop that exclusion.
- Release assets are capped at 2 GiB each and don't count toward the git repo size. The catalog's URLs need repo access (private repo).
- The plugin needs a fine-grained token on this repo only: **Contents: read & write** and **Pull requests: read & write**.

## Rejected

- **Git LFS** — LFS bandwidth/storage quotas and a heavier clone, for files nobody needs in a working tree.
- **Committing the media** — bloats history permanently; one 2K montage is ~10–30 MB.
- **One PR per asset** — PR noise and one Payload image rebuild per approval.
- **Direct commits to `main`** — the ruleset forbids it, and the index should get a human look.
- **Payload's own media collection first** — the right home for *rendering* media later, but the backup shouldn't wait on a collection + storage adapter.
