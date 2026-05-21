# 0002 — Studio stack in homelab-iac: Payload + Postiz + Postgres, one stack

**Status:** Proposed (directional — not for immediate execution)
**Date:** 2026-05-20
**Decider:** Josh
**Drafter:** agent, brand session
**Supersedes (partially):** ADR 0001 phase 10 ("Deploy to homelab" with provisional `stacks/site/`) — this ADR makes that concrete and broadens it.

## Context

ADR 0001 lands `studio-brand` as a Payload CMS + Next.js app. Payload becomes the marketing hub + content pipeline. The remaining gap: **deployment**. Where does Payload run, and what does it run with?

Adjacent need: **a scheduler.** The content strategy already names [Postiz](https://postiz.com) as the likely cross-posting tool — open-source, multi-channel, self-hostable. Postiz is needed for the drip-feed (story.md decision ledger D7) and for the "one effort, many surfaces" pipeline.

Adjacent reality: we already run a fully owned `homelab-iac` stack. AI services live in `stacks/ai/`, media in `stacks/media/`, observability in `stacks/o11y/`, infrastructure in `stacks/infra/`, protoMaker staging in `stacks/automaker/`. Adding a sibling stack is the obvious move.

Both Payload and Postiz are **TypeScript/Node services that want Postgres**. Both will eventually serve traffic from `protolabs.studio` (public) and `proto-labs.ai` (internal admin). Both want backup + observability hooks. Co-locating them in **one stack** lets them share Postgres, Caddy, network policy, and backup scripts.

## Decision

Provision a new stack at **`stacks/studio/`** in `homelab-iac`. It contains Payload, Postiz, a shared Postgres instance, and a Caddy reverse proxy. Both apps deploy via `infisical run -- docker compose up -d`, same pattern as the existing stacks.

### Services in the stack

| Service | Role | Image | Internal port | Public domain |
|---|---|---|---|---|
| **payload** | Marketing site + blog + content pipeline + admin UI | Custom build of `apps/payload` from studio-brand | 3000 | `protolabs.studio` (public) + `protolabs.studio/admin` (Tailscale-gated at network layer) |
| **postiz** | Multi-channel social scheduling | `ghcr.io/gitroomhq/postiz-app` (or self-built) | 3000 (mapped) | `postiz.proto-labs.ai` (internal) |
| **postgres** | Shared DB for Payload + Postiz | `postgres:16-alpine` | 5432 | not exposed |
| **redis** | Postiz queue/cache backend | `redis:7-alpine` | 6379 | not exposed |
| **caddy** | TLS-terminating reverse proxy | `caddy:2-alpine` | 80/443 | reads `Caddyfile`; Cloudflare DNS challenge for Let's Encrypt |

Postgres serves **separate logical databases** (`payload` and `postiz`) with separate users, not a shared schema. Backups dump both via the existing `scripts/backup-databases.sh` pattern.

### Domain split

Consistent with the brand foundation §0 lock (`protolabs.studio` = public, `proto-labs.ai` = services):

- **`protolabs.studio`** → Payload Next.js frontend (the marketing site, blog, public-facing content).
- **`protolabs.studio/admin`** → Payload admin UI. Same Next.js process, gated by Payload auth + Tailscale network policy at the Caddy layer.
- **`postiz.proto-labs.ai`** → Postiz admin UI. Internal scheduling tool. Tailscale-only.

### Network policy

- Caddy is the only TLS-terminating ingress. Cloudflare DNS challenge (matches `stacks/ai/`).
- Public routes (`protolabs.studio` root paths, public blog routes) reachable from the internet.
- `protolabs.studio/admin` and all `*.proto-labs.ai` subdomains restricted to Tailscale source IPs at the Caddy config level — same pattern as existing internal services.
- Postgres + Redis exposed only on the internal Docker network. No host-port forwarding.

### Integration points

The reason these two apps want to share a stack:

1. **Payload → Postiz handoff.** A Payload `afterChange` hook on the `Publications` collection (ADR 0001 Phase 5/6) calls Postiz's API to enqueue the platform-specific cuts. Postiz schedules them; Payload owns the source of truth.
2. **Postiz → Payload writeback.** Postiz can call back into Payload via webhook when a scheduled post actually publishes (date confirmed, URL returned). Payload records the publication-id and timestamp on the Publication record.
3. **Shared Postgres.** Two logical databases; one operational footprint. Backup script handles both.
4. **Shared Caddy + DNS.** One TLS cert per domain; one ingress to monitor.
5. **Shared Langfuse traces** (via the LiteLLM gateway in `stacks/ai/`) for AI-assisted drafting inside Payload. No new tracing infra.

### Data + volumes

```
/var/lib/protolabs/studio/
├── postgres/                     # shared PG data dir
├── postiz/
│   ├── uploads/                  # Postiz media
│   └── redis/                    # Redis RDB/AOF
├── payload/
│   └── uploads/                  # Payload media (option to point at S3/MinIO later)
└── backups/                      # daily pg_dump + Infisical exports
```

Media uploads under `payload/uploads/` and `postiz/uploads/` for now. If we hit storage limits or want CDN behavior, swap to S3/MinIO (S3-compatible). Easier to defer than to over-engineer.

### Backups

Extend the existing `scripts/backup-databases.sh` pattern:

- Daily `pg_dump` of both logical DBs to `backups/YYYY-MM-DD/`.
- Daily rsync of `payload/uploads/` and `postiz/uploads/` to the RAID array.
- Infisical secret export to RAID (same as today).
- Weekly off-site sync (TBD location).

## Possible future tenants of this stack

Naming the stack `stacks/studio/` (not `stacks/site/`) leaves room for related services to land here later. Candidates, not committed:

- **Listmonk** — open-source newsletter / mailing list. Replaces Substack for owned-channel email.
- **Plausible / Umami** — privacy-respecting analytics, self-hosted. Pairs with the marketing site.
- **Meilisearch / Typesense** — search for the blog.
- **Discord bot** — community ops. Could equally live in `stacks/automaker/` or its own stack; depends on what it touches.
- **Mautic** — marketing automation. Heavyweight; probably out unless we hit a specific need.

The stack name "studio" is broad enough; we don't have to pre-commit to any of these.

## Tradeoffs

- **Shared Postgres is operational simplicity, not isolation.** If one app generates load that hurts the other (Postiz's scheduler hammering during burst publish), we'd split. Defer until we hit it.
- **Caddy as single ingress** simplifies TLS but is a single point of failure for the stack. Acceptable for the homelab tier.
- **Payload + Postiz on the same host** is fine until they grow. Splitting hosts means duplicating the deployment config but the docker-compose pattern handles that — change `host:` annotations, redeploy.
- **No Kubernetes here.** docker-compose + Ansible matches the rest of `homelab-iac`. Bring k8s back if and when the studio needs it (probably never on this hardware tier).

## Open questions

- **Media storage**: local volume now, S3/MinIO later, or S3/MinIO from day one? Lean: local now; switch if storage hits 10+ GB or we need CDN.
- **Postiz integration mechanism**: direct REST API from Payload's hook, or a queue (BullMQ / Redis-backed)? Lean: REST first; queue if reliability issues surface.
- **Where does the front-end live?** Co-located in `apps/payload/` (Next.js + Payload, one process — current scaffold) vs. separate `apps/site/` calling Payload as a headless API. The current ADR 0001 scaffold goes co-located. Confirm before deploy.
- **DNS provider for Cloudflare challenge**: Cloudflare API token already exists in Infisical (used by `stacks/ai/`); reuse or split per stack. Lean: reuse — simpler.
- **Tailscale ACLs**: which Tailscale tags get to hit the admin paths? Default: every node in the studio tailnet. Tighten if we ever add visitor / contractor nodes.

## Implementation order (when we get there)

This is the post-ADR-0001-Phase-9 work — i.e., after the Payload pipeline is producing content. Not immediate.

1. **`stacks/studio/docker-compose.yml`** — Caddy, Postgres (2 DBs), Redis, Payload, Postiz. Pinned versions.
2. **`stacks/studio/Caddyfile`** — domain routing + Tailscale ACL annotations.
3. **`stacks/studio/.env.example`** — Infisical-managed secrets (PG passwords, Payload secret, Postiz secrets, Cloudflare API token).
4. **`scripts/backup-studio.sh`** — daily backup hook.
5. **Build pipeline for the Payload image** — multi-stage Dockerfile in `apps/payload/Dockerfile`, GitHub Action that pushes to GHCR.
6. **Postiz config** — pre-create OAuth apps for each social channel; load tokens via Infisical.
7. **DNS** — Cloudflare records for `protolabs.studio` (A → homelab WAN IP) and `postiz.proto-labs.ai` (A → Tailscale IP).
8. **First deploy** — `make studio` (new target in homelab-iac Makefile). Smoke-test admin login + a test publication round-trip Payload → Postiz → social channel.
9. **Cut over** `protolabs.studio` from whatever currently serves it (the protoMaker site bundle) to the new Payload stack.

Total estimated effort once started: ~3–5 dedicated sessions. None of which has to happen until ADR 0001 phases 1–9 land.

## Consequences for the brand

The marketing site living in a stack we provision in our own homelab is **the most direct possible expression of the through-line** — "we went the other way." No platform-hosted blog, no managed CMS, no marketing-tool subscription. Story doc updates when this lands.

The substrate count goes from 6 → 7 when the marketing hub deploys (the `homelab-iac` substrate gains a new stack; the studio-brand substrate gains a deployment story).

## Ledger entries linking here

- `docs/brand/story.md` — D8 (forthcoming) when this ADR moves from Proposed → Accepted.
- `docs/portfolio/overview.md` — substrate count + stack list update when deployed.
- ADR 0001 phase 10 ("Deploy to homelab") — superseded in scope by this ADR's implementation order.
