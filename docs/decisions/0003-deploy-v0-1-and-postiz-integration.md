# 0003 — Deploy v0.1 + Postiz integration design

**Status:** Proposed (planning artifact — open questions noted; not for execution until voice work lands)
**Date:** 2026-05-20
**Decider:** Josh
**Drafter:** agent, brand session
**Relates to:** [ADR 0001](0001-payload-cms-and-ts-consolidation.md) (Payload pivot — phases 1–8 done) · [ADR 0002](0002-studio-stack-payload-postiz-in-homelab.md) (homelab stack — sketched but not concretized)
**Gating:** voice not yet dialed in — no content ships until that lands, and deploy follows.

## Context

ADR 0001 phases 1–8 are done. The marketing site renders locally; the data layer + AI endpoints + MCP server all work. ADR 0002 sketched `stacks/studio/` in homelab-iac at a directional level.

This ADR concretizes two things ADR 0002 left loose:

1. **What needs to change in studio-brand for production deploy** — Dockerfile, Postgres swap, build pipeline.
2. **The actual Payload ↔ Postiz contract** — what Postiz's public API looks like, what calls Payload makes, what to do about the missing webhook channel.

Josh's gating signal: voice isn't tuned yet, no content goes out until it is. This ADR is the deployment scaffolding — when voice is ready, the path to "live blog with scheduled cross-posting" is the work below.

## Decision (the arc)

Three workstreams, ordered:

1. **Production-ready Payload image** (studio-brand changes)
2. **Postiz integration contract** (Payload ↔ Postiz — design now, build with the homelab cutover)
3. **Cutover** to homelab per ADR 0002

## Workstream 1 — studio-brand production readiness

A pre-deploy checklist. Each item is one focused change; none blocks the others except in the order listed.

| # | Change | File / location | Notes |
|---|---|---|---|
| 1.1 | Add `@payloadcms/db-postgres` dependency | `apps/payload/package.json` | Same major version as the rest of the Payload deps |
| 1.2 | Conditional db adapter | `apps/payload/src/payload.config.ts` | `process.env.DATABASE_URI?.startsWith('postgres')` → postgres, else sqlite. Keeps local dev SQLite-fast |
| 1.3 | Verify Postgres locally | one-off — `docker run postgres:16` | Smoke: seed runs, admin works, no schema drift surprises |
| 1.4 | `apps/payload/Dockerfile` | multi-stage | Stage 1: pnpm fetch + install. Stage 2: `next build`. Stage 3: `node` runtime with `.next/standalone` + the seed CLI. Run `payload generate:importmap` in the build stage so dashboards render |
| 1.5 | Env contract | `apps/payload/.env.example` | Document `PAYLOAD_PUBLIC_SERVER_URL`, `DATABASE_URI`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `POSTIZ_API_URL`, `POSTIZ_API_KEY` |
| 1.6 | GHCR push on `main` | `.github/workflows/payload-image.yml` | Build + push to `ghcr.io/protolabsai/payload:latest` and `:sha-<short>` |
| 1.7 | First-boot seed in prod | new env var `RUN_SEED_ON_BOOT=true` | If set, the container runs `pnpm seed` once. Use only for fresh DBs |
| 1.8 | Healthcheck endpoint | `apps/payload/src/endpoints/health.ts` | Returns `200 {ok:true}` if the DB ping succeeds. Used by Caddy + Docker healthcheck |

## Workstream 2 — Postiz integration contract

### What Postiz actually exposes

Per [docs.postiz.com/public-api](https://docs.postiz.com/public-api) (read 2026-05-20):

- **Auth**: `Authorization: <api-key>` header (no `Bearer` prefix). Get the key from Settings → Developers in the Postiz admin.
- **Base URL**: `https://{POSTIZ_BACKEND}/public/v1` for self-hosted.
- **Create post**: `POST /posts`. Body shape:
  ```json
  {
    "type": "schedule",
    "date": "2026-06-01T10:00:00.000Z",
    "shortLink": false,
    "tags": [],
    "posts": [
      {
        "integration": { "id": "<postiz-integration-id>" },
        "value": [{ "content": "the post text" }],
        "settings": { "__type": "twitter" },
        "image": [{ "id": "...", "path": "..." }]
      }
    ]
  }
  ```
- **Upload media**: `POST /upload` (multipart) — pre-upload, then reference by `{id, path}` in the post.
- **List integrations**: `GET /integrations` — returns the configured channels Postiz can publish to.
- **List posts**: `GET /posts` — for reconciliation.
- **Change status**: `POST /posts/change-status` — for cancel/reschedule.
- **Rate limit**: 90 create-post requests per hour (self-hosted). Comfortably above our cadence.

### What Postiz does NOT expose

**No documented outbound webhooks.** Postiz publishes posts on its own schedule; there's no documented callback to tell Payload "your post went live." This is a meaningful gap for the design.

Implications:
- We can't push-update `Publication.published_date` or `external_url` reactively.
- We have to **poll**.
- Or trust the schedule (post.date passed + Postiz still has it → assume published).

### Decision: optimistic publish + reconciliation poll

Two-layer model:

1. **Optimistic**: when Payload submits the post to Postiz successfully, the Publication is marked `pub_status='scheduled'` with `external_id=<postiz-post-id>` + `scheduled_date` echoed.
2. **Reconciliation poll**: a background job in Payload (cron, every 15 minutes) calls `GET /posts` for each `Publication` with `pub_status='scheduled'` and `scheduled_date < now`. If Postiz reports the post is sent, mark `pub_status='published'` + `published_date=now`. If Postiz reports it failed or is missing, mark `pub_status='missed'` and surface in the admin.

Skip writeback complexity until the poll layer proves insufficient. Most posts will be one-shot scheduled — the poll catches the state change within 15 minutes, which is fine for a blog/social feed.

### The Payload-side flow

```
Cut (cut_status='approved')   ──┐
                                ├──► Publications.afterChange hook
Publication (scheduled_date)  ──┘            │
                                             ▼
                                        Postiz API: POST /upload (per media)
                                        Postiz API: POST /posts (with integration id)
                                             │
                                             ▼
                            store external_id on the Publication
                            transition pub_status → 'scheduled'
                                             │
                              (some hours/days later — scheduled_date passes)
                                             │
                            cron job hits Postiz: GET /posts/<id>
                                             │
                            if sent → pub_status='published', published_date=now, external_url=<from Postiz>
                            if failed → pub_status='missed', leave notes for admin review
```

### Channel mapping

Each `surface-template` maps to one Postiz integration. Add `postiz_integration_id` to `SurfaceTemplates` (optional field) so the hook can resolve it: `cut.surface.postiz_integration_id`. Configuring the integrations is a one-time Postiz UI step per channel (Twitter/X, Discord, LinkedIn).

Surfaces with no Postiz mapping (e.g., `blog-opening` — the blog post itself, not a cross-post) skip the Postiz call entirely. The Publication still gets `pub_status='published'` directly from the Payload publish action.

### Error model

- `POST /posts` 4xx → log the error, do NOT transition cut_status. Surface as an admin notification.
- `POST /posts` 5xx → log + retry once after 60s; if still failing, leave cut at `approved` and notify.
- Token expired (typically 401) → Postiz surfaces this in its own UI; Payload doesn't try to re-auth. Log + notify only.
- Reconciliation poll mismatch (Postiz no longer has the post) → mark as `missed`, never silently drop.

## Workstream 3 — Cutover plan

When workstreams 1 + 2 are ready AND voice is dialed in:

1. Build the Payload image, push to GHCR.
2. Deploy `stacks/studio/` per ADR 0002 — but with the design above already wired.
3. Smoke-test in the homelab (admin works, can publish a test post, Postiz round-trips successfully).
4. Verify `protolabs.consulting` forwards to `protolabs.studio/consulting`.
5. Wait until voice is locked + at least one real post is approved.
6. Update DNS: `protolabs.studio` A record → homelab WAN IP.
7. Watch logs for 24h.
8. Delete old static site assets.

## What's currently at `protolabs.studio`

Open question — needs verification. Likely the static site bundled at `~/dev/automaker/site/`, served from a static host. The cutover replaces it. Any URLs we need to preserve as redirects?

- `/consulting` — covered (now a real Next.js page).
- `/report` — there's a `~/dev/automaker/site/report/index.html` that exists. Not yet ported. Open: do we need it on day 1?
- `/data` — same question.

## Decisions (locked 2026-05-20 by Josh)

- **Image storage** → **MinIO from day 1.** Wire `@payloadcms/storage-s3` against MinIO in `stacks/studio/`. Cleaner upgrade path; avoids the local-volume → S3 migration later.
- **Auth on `/admin`** → **Tailscale-only.** Caddy restricts access to Tailscale source IPs at the network layer; Payload's own auth is secondary defense-in-depth. No public exposure of `/admin`.
- **`/report` and `/data` static pages from `automaker/site/`** → **shelved.** Not ported; no redirect — the old paths just go away. If we need them back, port from automaker source.
- **Channel order for first OAuth wiring** → **Twitter/X → Discord → LinkedIn.** Matches the surfaces we ship first and the order of audience priority.
- **Cutover trigger** → **N posts queued.** Voice dialed in *and* a meaningful queue of approved posts in Publications, not a one-piece soft-launch. We want the system observably running, not "just shipped a thing."
- **`RUN_SEED_ON_BOOT`** → **never default-on; one-shot ops step.** Production seed is a manual operation: spin up an ephemeral container with `DATABASE_URI=<prod-postgres>` and `pnpm seed`, tear down. Documented as a Makefile target in homelab-iac when the deploy lands.

## No-longer-open questions

- **Postiz hosting**: shared in `stacks/studio/` per ADR 0002. Confirmed.

## What this ADR is NOT

- Not an ADR to *deploy now*. Voice gates.
- Not a Postiz feature request. Webhooks not existing is a fact, not a blocker.
- Not the final word on the Postiz integration shape. Polling can be replaced with proper webhooks if the Postiz project adds them, or if we PR them in. Built optimistically, replaceable.

## Decision criteria for moving Proposed → Accepted

- Voice is dialed in (Josh's gate).
- Workstream 1 changes built + locally tested (Dockerfile + Postgres mode).
- One smoke-test post round-trips through Postiz in a staging stack.
- DNS cutover plan reviewed.

## Ledger entries linking here

- ADR 0002 — `stacks/studio/` design (concretized here on the Payload-side + Postiz-side specifics).
- ADR 0001 — phase 10 ("Deploy to homelab") now decomposes into this ADR's workstreams.
- `docs/explanation/story.md` — D9 forthcoming when this ADR moves Proposed → Accepted.
