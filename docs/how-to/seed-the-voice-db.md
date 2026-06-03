# Seed the voice DB (make a spec change live)

The voice system is **DB-driven at runtime.** The running Payload serves voice
principles, lexicon, style rules, and surface templates *from its database* —
that's what the MCP `voice_context` tool and the `/api/voice/*` endpoints
compose into a system prompt. The JSON specs at [`specs/voice/`](../../specs/voice/)
are the **source of truth**, but editing a spec changes nothing at runtime until
it's **seeded** into the DB.

So the loop is always: **edit spec → seed → live.**

This guide covers seeding locally (dev) and on prod (the live studio stack).

---

## TL;DR

| Where | Command |
|---|---|
| **Local dev** | `cd apps/payload && pnpm seed` |
| **Prod (live)** | on the studio host: `infisical run --domain https://secrets.proto-labs.ai/api --env=prod -- docker compose run --rm seed` |

The seed is **idempotent** — it upserts by stable identifier and never deletes.
Re-running is always safe.

---

## What the seed does

`pnpm seed` (→ `apps/payload/src/seed/index.ts`) reads the specs and upserts each
collection by a **stable key**:

| Collection | Spec | Upsert key |
|---|---|---|
| `voice-principles` | `specs/voice/principles.json` | `id_code` (e.g. `P8`) |
| `lexicon-entries` | `specs/voice/lexicon.json` | `rule` + `term` (composite) |
| `style-rules` | `specs/voice/style.json` | `id_code` |
| `surface-templates` | `specs/voice/surfaces/*.json` | `surface_id` |

Because principles upsert by `id_code`, you can freely change a principle's
`slug`, `title`, or `body` and the existing record updates **in place** — no
duplicate, no orphan. (This is how the v5 `P8` rename
`money-is-voluntary → open-core-paid-edges` applied cleanly.)

New surface files are auto-discovered (the seed globs `surfaces/*.json`).

---

## Local dev

Requires `apps/payload/.env.local` with at least `DATABASE_URI` + `PAYLOAD_SECRET`
(see [run-the-stack](run-the-stack.md)).

```bash
cd apps/payload
pnpm seed
# [seed] voice-principles:  0 created, 20 updated (20 total)
# [seed] lexicon-entries:   0 created, 89 updated (89 total)
# [seed] style-rules:       0 created, 11 updated (11 total)
# [seed] surface-templates: 0 created, 14 updated (14 total)
# [seed] voice seed complete
```

The local API then reflects the change at `http://localhost:3000/api/voice/*`.

---

## Prod (the live studio stack)

Prod Payload runs as `ghcr.io/protolabsai/payload:latest` in the `studio`
compose on the **ava** node (see [ADR 0002](../decisions/0002-studio-stack-payload-postiz-in-homelab.md)
/ [ADR 0003](../decisions/0003-deploy-v0-1-and-postiz-integration.md)). Two facts
make the prod path what it is:

1. **Specs are baked into the image** at build time. The
   [`payload-image.yml`](../../.github/workflows/payload-image.yml) workflow
   **auto-rebuilds `:latest` on every push to `main`** touching `specs/**`,
   `apps/payload/**`, `packages/**`, or `schemas/**`. So your merged spec change
   is in a fresh image within ~6 minutes — no manual build.
2. **The container never seeds on boot** (its `CMD` is `migrate && start`). Seeding
   is a **deliberate, on-demand step** — by design (see the caveat below).

### Steps

On the studio host (ava), from the deployed compose dir
(`homelab-iac/stacks/studio/`):

```bash
# 1. (after merging a spec change) wait for the payload-image build to finish:
gh run list --workflow=payload-image.yml --repo protoLabsAI/protoContent --limit 1

# 2. run the on-demand seed service. pull_policy: always pulls the freshest
#    image first, so it seeds from the latest specs:
infisical run --domain https://secrets.proto-labs.ai/api --env=prod -- \
  docker compose run --rm seed
```

`seed` is a profile-gated service (`profiles: [seed]`) — it never starts with
`up -d`, only when you invoke it. It shares the `payload` service's env via a
YAML anchor, so its DB/secret config can't drift. Definition lives in
[`stacks/studio/docker-compose.yaml`](../../stacks/studio/docker-compose.yaml)
(staged) and the live `homelab-iac/stacks/studio/docker-compose.yml`.

> **Order matters.** Seed *after* the new image exists, or `pull_policy: always`
> will still have the older `:latest` and you'll re-seed stale specs.

---

## Verify it's live

The voice collections are public-read. Check on the live API:

```bash
# A specific principle — confirm the field you changed:
curl -s 'https://protolabs.studio/api/voice-principles?where%5Bid_code%5D%5Bequals%5D=P8&limit=1' \
  | python3 -c "import sys,json;p=json.load(sys.stdin)['docs'][0];print(p['id_code'],p['slug'],'—',p['title'])"
# → P8 open-core-paid-edges — Open core, paid edges

# Surfaces present:
curl -s 'https://protolabs.studio/api/voice/surfaces' \
  | python3 -c "import sys,json;print([s.get('id') for s in json.load(sys.stdin)])"

# The composed system prompt for a surface (plain text — this is what an agent gets):
curl -s 'https://protolabs.studio/api/voice/context?surface=sales-page' | head
```

---

## The going-forward loop

```
edit specs/voice/*  →  PR + merge to main  →  image auto-rebuilds (~6 min)
   →  docker compose run --rm seed (on ava)  →  verify on the API  →  live
```

---

## Caveats

- **No prune.** Removing a record from a spec does **not** delete it from the DB.
  Delete it manually in the admin UI. (A `--prune` flag is a future enhancement.)
- **Sync is one-way (spec → DB).** Seeding overwrites DB records from the specs.
  Any edit made directly in the admin UI that hasn't been written back to the
  specs will be **clobbered** on the next seed. (Spec round-trip is forthcoming.)
- **This is why the container does not seed on boot** — an auto-seed-on-restart
  would silently clobber live admin edits. Keep seeding deliberate until
  round-trip exists.
- **Migrations are separate.** The seed only moves *data*. A change to a Payload
  *collection schema* is a `payload migrate` concern (runs on container boot),
  not a seed concern. Voice spec edits are data-only and never need a migration.

## See also

- [Add a voice spec](add-a-voice-spec.md) — the upstream step (write the spec).
- [Run the stack](run-the-stack.md) — local boot + env.
- [Use the MCP tools](use-the-mcp-tools.md) — how the seeded data reaches agents.
