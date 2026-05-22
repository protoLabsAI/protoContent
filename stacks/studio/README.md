# `stacks/studio/` — Docker Compose stack for the ava node

Self-contained Docker Compose stack landing protoLabs.studio's marketing hub + content pipeline + Postiz scheduling on a single host. Designed for the **ava node** in the homelab (single RTX A6000, currently co-tenanting ComfyUI + Ollama + protoBanana).

This directory **stages here** in `studio-brand` so you can review the design alongside the code that consumes it. **Deploying** moves the directory into `homelab-iac/stacks/studio/` and runs `infisical run -- docker compose up -d` per the homelab convention.

See [ADR 0002](../../docs/decisions/0002-studio-stack-payload-postiz-in-homelab.md) for the high-level design and [ADR 0003](../../docs/decisions/0003-deploy-v0-1-and-postiz-integration.md) for the Payload-side workstream that this stack consumes.

## Services

| Service | Role | Image | Network port |
|---|---|---|---|
| `caddy` | TLS-terminating reverse proxy | `caddy:2-alpine` | 80, 443 |
| `payload` | Marketing site + content pipeline + admin UI | `ghcr.io/protolabsai/payload:latest` | internal 3000 |
| `postiz` | Multi-channel scheduling | `ghcr.io/gitroomhq/postiz-app:latest` | internal 5000 (nginx) |
| `postgres` | Shared DB (logical: `payload` + `postiz`) | `postgres:16-alpine` | internal 5432 |
| `redis` | Postiz queue backend | `redis:7-alpine` | internal 6379 |
| `temporal` | Workflow engine (Postiz dependency, v2.21+) | `temporalio/auto-setup:1.28.1` | internal 7233 |
| `temporal-postgresql` | Temporal's own Postgres | `postgres:16-alpine` | internal 5432 |
| `temporal-elasticsearch` | Temporal visibility store | `elasticsearch:7.17.27` | internal 9200 |
| `reconcile` | Cron sidecar polling `/api/postiz/reconcile` every 15 min | `alpine:3.19` | none |

## Resource budget on the ava node

The ava node already runs ComfyUI + Ollama + the protoBanana gradio app. Those are GPU workloads. The studio stack is CPU/RAM only — no GPU contention:

| Service | Typical RSS | Notes |
|---|---|---|
| caddy | ~30 MB | low |
| payload (Next standalone) | ~250-400 MB | scales with admin + frontend usage |
| postiz | ~200-400 MB | scales with queue depth |
| postgres (shared payload+postiz) | ~150 MB | grows with content + scheduling data |
| redis | ~30 MB | Postiz queue only |
| temporal | ~300-400 MB | workflow engine, JVM-backed Go runtime |
| temporal-postgresql | ~100 MB | temporal's metadata + history |
| temporal-elasticsearch | ~400-600 MB | JVM heap pinned at 256MB; ES baseline overhead |
| reconcile | ~5 MB | curl in a loop |
| **total** | **~1.7 – 2 GB** | well within the ava node's 125 GB RAM |

Disk usage: under 5 GB for software + working data in the first year, dominated by Postiz media uploads. Backed up to RAID per the homelab convention.

## Routing model

- `protolabs.studio` — public marketing site (Payload Next frontend).
- `protolabs.studio/admin` — **Tailscale-only** at the Caddy layer.
- `protolabs.studio/api/postiz/*` — **Tailscale-only** (reconcile + integrations).
- `protolabs.studio/api/*` — public, but writes are role-gated by Payload itself (per [ADR 0004](../../docs/decisions/0004-agent-auth-and-permissions.md)).
- `postiz.proto-labs.ai` — **Tailscale-only**.

The Tailscale CIDR in `Caddyfile` is a placeholder (`100.64.0.0/10`); substitute the actual homelab tailnet range before first deploy.

## Deploy walkthrough

### Prerequisites (one-time per host)

1. Docker + Compose plugin installed on the ava node.
2. Tailscale node running, tagged appropriately for ACL routing.
3. `infisical` CLI installed and authenticated against the studio-brand Infisical project (`54e870e6-9d2e-4f24-a47b-d5f89db5d146`).
4. Cloudflare DNS records:
   - `protolabs.studio` A → ava node's WAN IP
   - `postiz.proto-labs.ai` A → ava node's Tailscale IP
5. GHCR pull token if the Payload image is private (currently public).

### First deploy

```bash
# Land the stack files on the ava node (likely via homelab-iac).
cd ~/dev/homelab-iac/stacks/studio

# Verify env coverage from Infisical.
infisical secrets --env=prod --projectId=54e870e6-9d2e-4f24-a47b-d5f89db5d146 | grep -E 'PAYLOAD|POSTIZ|POSTGRES|MINIO|GATEWAY|CLOUDFLARE'

# Bring it up.
infisical run --env=prod -- docker compose up -d

# Watch the logs the first time.
docker compose logs -f caddy payload postiz
```

### First-deploy seeding

The Payload image runs `pnpm seed` automatically only when `RUN_SEED_ON_BOOT=true` is set (per ADR 0003 — never default-on). For a fresh DB, run it as a one-shot:

```bash
docker compose run --rm \
  -e RUN_SEED_ON_BOOT=true \
  -e DATABASE_URI="postgresql://payload:..." \
  payload \
  node apps/payload/server.js
# After "voice seed complete" log, Ctrl-C and the container exits.
# DO NOT leave RUN_SEED_ON_BOOT=true in the persistent service.
```

(Alternative: log into the admin once + use the Payload admin UI's seed action if one is added. Until then, the env-flag flow is the operational reality.)

### Wiring Postiz integrations

After the stack is up:

1. Visit `https://postiz.proto-labs.ai` (Tailscale required).
2. Create your first user account.
3. Connect each social channel under Settings → Integrations:
   - Twitter / X first (matches our highest-priority surface)
   - Discord second
   - LinkedIn third
   (See bead `studio-brand-1qe` for the original channel-order decision.)
4. Generate a Postiz API key under Settings → Developers → Public API.
5. Push that key into Infisical as `POSTIZ_API_KEY`.
6. `docker compose restart payload reconcile` to pick up the new key.

### Mapping surfaces to Postiz integrations

In the Payload admin, for each `surface-template` that should cross-post:

1. Open the surface (e.g., `twitter-single`).
2. Set `postiz_integration_id` to the ID from `GET /api/postiz/integrations` (or from the Postiz admin).
3. Set `postiz_platform_type` to the matching platform (`x` for Twitter, etc.).
4. Optionally set `postiz_settings_extra` for platform-required fields (`{who_can_reply_post: "everyone"}` for X, etc.).

Surfaces without a `postiz_integration_id` (`blog-opening`, `readme-hero`, `release-notes`) skip Postiz — they ship via Payload directly.

## How the publish loop works

```
Cindi drafts in /admin → Cut.cut_status = "approved"
                                  │
                                  ▼ (afterChange hook)
                       maybePublishCutViaPostiz()
                                  │
                                  ▼
              Resolves surface → finds parent Publication
                                  │
                       (skip if no integration_id /
                        no scheduled_date / already submitted)
                                  │
                                  ▼
                          POST /posts (Postiz)
                                  │
                                  ▼
              Publication.external_id = postizPostId
              Publication.pub_status  = "scheduled"
                                  │
                                  ▼
            (time passes; Postiz publishes on its own schedule)
                                  │
                                  ▼
        Every 15 min: reconcile sidecar → /api/postiz/reconcile
                                  │
                                  ▼
                  GET /posts (Postiz, date window)
                                  │
        if state="PUBLISHED" → Publication.pub_status = "published"
                                Publication.published_date = now
                                Publication.external_url = releaseURL
        if state="ERROR"     → Publication.pub_status = "missed"
        otherwise            → leave alone, next cycle
```

## Backups

The studio-brand Infisical project includes the backup secrets. The homelab convention is:

- Daily `pg_dump` of both logical databases to `/var/lib/protolabs/studio/backups/YYYY-MM-DD/`.
- Daily rsync of `postiz_uploads` volume to the RAID array.
- Weekly off-site sync.

These should be wired by `homelab-iac/stacks/studio/Makefile` per the existing stack pattern.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Payload `/api/health` returns 503 | Postgres not ready or migration mismatch | `docker compose logs postgres payload`; check connectivity from inside the payload container |
| Postiz 502 from Caddy | Postiz still booting (takes 30-60s) | Wait; check `docker compose logs postiz` |
| Reconcile cron logs HTTP 401 | `PAYLOAD_API_KEY` not bound to an operator-role user | Issue/rotate the key via Payload admin per `docs/how-to/agent-api-keys.md` |
| Reconcile cron logs HTTP 403 | Key bound to a non-operator role | Check `Users` collection in admin; only operator can call `/api/postiz/*` |
| Cut transition to 'approved' doesn't fire Postiz | Surface missing `postiz_integration_id` or `postiz_platform_type` | Verify in admin; or no parent Publication; or Postiz env not set |
| All Postiz calls fail with 401 | `POSTIZ_API_KEY` wrong or revoked | Regenerate in Postiz admin → Settings → Developers; mirror to Infisical; restart `payload` + `reconcile` |

## Open follow-ups

- **Media uploads.** Cuts have a `media` array but the Postiz publish path doesn't yet pre-upload to `POST /upload` and reference. Text-only for v0.1; media is workstream-2-phase-2.
- **OAuth integration backfill in Postiz.** Each integration is a one-time Postiz UI step. Tracked in bead `studio-brand-1qe` follow-ons.
- **Multi-tenant Postiz.** Postiz supports `customer` filtering in list-posts; we don't use it. If the studio ever runs multiple personas through Postiz, revisit.
- **Switching reconcile to Postiz webhooks.** No documented webhooks today. If they ship, the cron sidecar comes out.
- **Moving from manual env mirror to the Infisical GitHub Action** (bead `studio-brand-1s2` for the release workflow; same path applies here).
