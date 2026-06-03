# How-to: Run the stack

Boot Payload, seed the voice collections, verify the endpoints. ~2 minutes from clone to running admin UI.

## Prerequisites

- Node 22+
- pnpm 9+
- Repo cloned, `pnpm install` already run from the root.

## Steps

```bash
# 1. From the repo root
cd apps/payload

# 2. Set env
cp .env.example .env.local

# Edit .env.local:
#   PAYLOAD_SECRET=<any 32+ chars>
#   DATABASE_URI=file:./payload.db
#   OPENAI_API_KEY=<litellm key for AI ops>
#   OPENAI_BASE_URL=https://api.proto-labs.ai/v1  (default; override if needed)

# 3. Populate voice collections from specs/voice/
pnpm seed
# Expected output:
#   [seed] voice-principles:  17 created or updated
#   [seed] lexicon-entries:   65 created or updated
#   [seed] style-rules:        7 created or updated
#   [seed] surface-templates: 11 created or updated
#   [seed] voice seed complete

# 4. Boot the dev server
pnpm dev
# Ready in ~1 second; admin at http://localhost:3000/admin
```

First boot will prompt you to create an admin user. Use any email and a memorable password — local dev only.

## Verify

```bash
# Frontend placeholder
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
# → 200

# Voice context (composed system prompt for an LLM)
curl -s 'http://localhost:3000/api/voice/context?surface=release-notes' | head -10
# → "You are drafting copy for **protoLabs.studio** — …"

# Voice surfaces (the 11 registered)
curl -s 'http://localhost:3000/api/voice/surfaces' | python3 -m json.tool | head -20
# → JSON list of {id, name, channel, role, tone_register}

# Voice principles
curl -s 'http://localhost:3000/api/voice-principles?limit=20&sort=id_code' \
  | python3 -c "import json,sys; print('\n'.join(f\"{p['id_code']}: {p['title']}\" for p in json.load(sys.stdin)['docs']))"
```

## Stop

```bash
# In the terminal running pnpm dev: Ctrl-C
# Or kill by PID:
kill $(pgrep -f "next dev")
```

## Re-seed (after editing specs)

The seed is idempotent — re-running upserts existing records by stable identifier instead of duplicating:

```bash
cd apps/payload
pnpm seed
# Expected: ... created, ... updated (same totals)
```

Voice updates flow: edit `specs/voice/*.json` → `pnpm seed` → API reflects the change. This is the **local** path; to push a spec change to **prod**, see [Seed the voice DB](seed-the-voice-db.md).

## When things go wrong

- **`SQLITE_ERROR: index already exists` on first boot** — harmless race between Payload's schema init and the seed. Hit the endpoint once, the error retries silently, and subsequent requests succeed.
- **`Error: missing secret key`** — `PAYLOAD_SECRET` isn't set in `.env.local`.
- **AI endpoints return 401 from the LLM** — `OPENAI_API_KEY` is missing or wrong. The endpoints themselves work; the gateway rejects.
- **`/admin` returns 500 with "InvalidConfiguration: users is not a valid admin user collection"** — Payload requires the `Users` collection to exist. It's included by default; if you forked and removed it, add it back.

## Production deployment

This how-to covers **local dev.** Prod is the `studio` compose on the **ava** node — `ghcr.io/protolabsai/payload:latest` behind Caddy/cloudflared at `protolabs.studio`, with the image auto-built on every `main` push by [`payload-image.yml`](../../.github/workflows/payload-image.yml). Design + rationale: [ADR 0002](../decisions/0002-studio-stack-payload-postiz-in-homelab.md) + [ADR 0003](../decisions/0003-deploy-v0-1-and-postiz-integration.md). The compose lives in `homelab-iac/stacks/studio/` (staged copy at [`stacks/studio/`](../../stacks/studio/)).

To push a **spec change** live in prod, see **[Seed the voice DB](seed-the-voice-db.md)** — the running container serves voice from the DB, so a merged spec edit only goes live once the prod DB is re-seeded.
