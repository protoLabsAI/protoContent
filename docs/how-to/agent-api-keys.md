# How-to: Issue + use agent API keys

The studio's MCP server can authenticate to Payload as a specific agent identity (Jon, Cindi, future Ava, etc.) using Payload's built-in API-key support. This guide walks the steps from "no keys exist" to "Cindi can capture corpus entries from a Claude Code session."

See [ADR 0004](../decisions/0004-agent-auth-and-permissions.md) for the design rationale and role matrix.

## Roles at a glance

| Role | Reads | Writes |
|---|---|---|
| `operator` | everything | everything |
| `jon` | content pipeline + voice | ideas, outlines |
| `cindi` | content pipeline + voice | drafts, cuts, corpus |
| `ava` | content pipeline + voice | reserved (future ops/scheduling) |
| `observer` | content pipeline + corpus + voice | nothing |

Voice collections (`voice-principles`, `lexicon-entries`, `style-rules`, `surface-templates`) are **public-read** — anyone can fetch them anonymously. Voice writes are operator-only.

## Step 1 — Create the agent user

In the Payload admin (`http://localhost:3000/admin` or your deployed URL):

1. Click **Users** in the sidebar.
2. Click **Create New**.
3. Fill in:
   - **Email** — anything stable. `cindi@protolabs.studio` is the convention.
   - **Password** — required by Payload but irrelevant for agent identities (they don't log in via the admin). Use a long random string and discard.
   - **Name** — `Cindi`.
   - **Role** — `Cindi — content writer` (or the appropriate role).
   - **Description** — optional. "Content writer agent. Authenticates via API key from the studio MCP server."
4. Save.

## Step 2 — Generate the API key

1. From the user's record, scroll to the **API Key** section.
2. Toggle **Enable API Key**.
3. Click **Generate**.
4. **Copy the key immediately.** Payload encrypts it at rest; you cannot view it again after closing the modal. If you lose it, regenerate.

## Step 3 — Store the key

**Dev (local):**

Edit `apps/payload/.env.local`:

```
PAYLOAD_API_KEY=<paste-the-key-here>
```

(For now, this is the single key the MCP server uses for every call. Per-agent routing lands later — see ADR 0004 §6.)

**Prod:**

Push the key into Infisical at the matching variable name. The homelab stack injects it at deploy time per `stacks/studio/` conventions (ADR 0002).

## Step 4 — Verify the key works

```bash
curl -s -H "Authorization: users API-Key <key>" \
  http://127.0.0.1:3000/api/users/me | python3 -m json.tool
```

You should see the user record (including `role`). If you see `null` or a 401, the key is wrong or the env didn't load.

Hit a role-gated endpoint:

```bash
# Should succeed for cindi
curl -s -X POST -H "Authorization: users API-Key <cindi-key>" \
  -H "content-type: application/json" \
  http://127.0.0.1:3000/api/corpus-entries \
  -d '{
    "id_code": "test-001",
    "origin": "human-written",
    "output": "test entry",
    "style": "protoLabs.studio"
  }'

# Should 403 for cindi (deletes are operator-only)
curl -s -X DELETE -H "Authorization: users API-Key <cindi-key>" \
  http://127.0.0.1:3000/api/corpus-entries/test-001
```

## Step 5 — Restart the MCP server

The MCP server reads `PAYLOAD_API_KEY` at startup. If you set it after Claude Code already launched the server, exit and re-enter the project so the env reloads.

After restart, `mcp__studio_brand__corpus_capture` (called by Cindi) sends the key on every Payload call. Cindi can now write to the corpus from a Claude Code session.

## Rotating a key

1. In admin → user record → API Key → **Regenerate**.
2. Update the env (local + Infisical).
3. Restart the MCP server.

Old keys are invalidated immediately — no parallel-key window.

> **Heads-up:** rotating `PAYLOAD_SECRET` invalidates **all** API keys (Payload encrypts keys with the secret). After a secret rotation, regenerate every agent key.

## Revoking access

To revoke an agent:

1. Admin → user record → API Key → **Disable** (or **Regenerate** without distributing the new key).
2. Or delete the user entirely if the role is no longer needed.

A disabled key returns 401 on the next request; downstream callers should fail visibly rather than silently degrade.

## Common failures

| Symptom | Cause | Fix |
|---|---|---|
| 401 on every call | env var not loaded | Check `.env.local`; restart MCP server |
| 401 after a working period | `PAYLOAD_SECRET` rotated | Regenerate all keys |
| 403 on writes | role doesn't permit the op | Check role matches the expected scope ([role matrix](../decisions/0004-agent-auth-and-permissions.md)) |
| 200 but writes don't appear | hitting the wrong instance | Check `PAYLOAD_API_URL` env on the MCP server |

## When you don't need a key

If the only operations you're doing are reads against voice collections (`voice-principles`, `lexicon-entries`, `style-rules`, `surface-templates`) or the composed `/api/voice/context` endpoint, no key is needed — those routes are public-by-design. The marketing site's homepage and `/work` page work this way.

Writes, corpus capture, and any read of the content pipeline collections all require auth.
