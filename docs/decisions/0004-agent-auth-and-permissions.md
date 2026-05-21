# 0004 — Agent auth + role-based API permissions

**Status:** Proposed (plumbing now; key issuance pending Josh)
**Date:** 2026-05-20
**Decider:** Josh
**Drafter:** agent, brand session
**Relates to:** [ADR 0001](0001-payload-cms-and-ts-consolidation.md) (Payload pivot) · [ADR 0003](0003-deploy-v0-1-and-postiz-integration.md) (deploy + Postiz)

## Context

We have a working MCP server (`apps/mcp-server/`) exposing six tools that talk to Payload over HTTP. Today every call is anonymous — Payload's public-read collections are open and authenticated-only collections require a session cookie (admin UI only).

As we add more agents (Jon, Cindi, future Ava-equivalent), each one wants distinct scope:

- **Cindi** writes drafts + cuts + corpus entries. Should not be able to delete publications or rewrite the brand voice.
- **Jon** writes ideas + outlines. Should not be able to write drafts or publish.
- **Operator (Josh)** ships everything. Full access.
- **Future Ava-equivalent** triggers scheduling jobs. Read-everything, write-state.
- **Future observer / audit role** reads everything, writes nothing.

Anonymous-everywhere isn't right for the trajectory. Single-user-with-admin-token isn't right either — we want per-agent identity so the audit trail tells us *who* made a change.

## Decision

Roles on the Users collection + Payload-native API keys + role-aware access functions across the content collections. The MCP server becomes role-aware: an `actingAs` env (or future per-tool arg) selects which agent's key to send.

Keys themselves are **not issued in this commit** — the plumbing lands now; key issuance is a Josh-driven ops step. Without a key, the MCP server falls back to anonymous (current behavior) so v0.1 keeps working.

## What lands now

### Payload side

1. **Enable `useAPIKey` on Users.** Per Payload docs, this adds an `apiKey` field to each user with a generate button in the admin. Keys are encrypted at rest.

2. **Add a `role` field to Users.** Enum: `operator`, `jon`, `cindi`, `ava`, `observer`. Default `operator` for any seeded user. Required on create.

3. **Add a role-checking helper** at `apps/payload/src/lib/access.ts`:
   ```ts
   export const hasRole = (allowed: Role[]) => ({ req: { user } }) => {
     if (!user) return false;
     return allowed.includes(user.role);
   };
   ```

4. **Tighten the collection access functions** to use the helper:

   | Collection | read | create | update | delete |
   |---|---|---|---|---|
   | `voice-principles` | open (public brand info) | `[operator]` | `[operator]` | `[operator]` |
   | `lexicon-entries` | open | `[operator]` | `[operator]` | `[operator]` |
   | `style-rules` | open | `[operator]` | `[operator]` | `[operator]` |
   | `surface-templates` | open | `[operator]` | `[operator]` | `[operator]` |
   | `corpus-entries` | `[operator, observer]` | `[operator, jon, cindi]` | `[operator]` | `[operator]` |
   | `ideas` | `[operator, jon, cindi, ava, observer]` | `[operator, jon]` | `[operator, jon]` | `[operator]` |
   | `outlines` | same as ideas | `[operator, jon]` | `[operator, jon]` | `[operator]` |
   | `drafts` | same as ideas | `[operator, cindi]` | `[operator, cindi]` | `[operator]` |
   | `cuts` | same as ideas | `[operator, cindi]` | `[operator, cindi]` | `[operator]` |
   | `publications` | `[operator, jon, cindi, ava, observer]` | `[operator]` | `[operator]` | `[operator]` |
   | `users` | `[operator]` | `[operator]` | `[operator]` (or self) | `[operator]` |

   Voice collections stay **public-read** — brand voice IS the public-facing artifact; gating it would defeat the point. Voice **writes** lock to operator.

### MCP server side

5. **Authorization header.** `apps/mcp-server/src/payloadClient.ts` reads `PAYLOAD_API_KEY` env. When set, includes `Authorization: users API-Key <key>` on every request to Payload. When unset, no header (anonymous — current behavior, preserves backward compatibility).

6. **Per-agent key support (deferred to next iteration).** The shape:
   ```
   PAYLOAD_API_KEY            # default key the MCP server uses
   PAYLOAD_API_KEY_JON        # optional override when actingAs='jon'
   PAYLOAD_API_KEY_CINDI      # optional override when actingAs='cindi'
   ```
   Plumbing for this lands; the `actingAs` argument on MCP tools is left for a follow-on commit (depends on Claude Code conventions for skill-to-MCP identity propagation, which we haven't pinned yet).

### Ops side

7. **Operational doc** at `docs/how-to/agent-api-keys.md` walks the manual-for-now process:
   - Create the agent user in `/admin`
   - Set role
   - Generate API key
   - Store key in `.env.local` (dev) or Infisical (prod)

## What does NOT land now

- **No key issuance.** Josh creates the agent users + keys when he's ready. The system runs as today until that step.
- **No per-agent automatic key resolution.** All MCP tool calls authenticate with the same key (the env-set `PAYLOAD_API_KEY`). When per-agent identity matters, we add the `actingAs` plumbing.
- **No revocation tooling.** Payload's API-key revocation is via the admin UI (delete and regenerate). If we need programmatic revocation later, it's a follow-on.
- **No SSO, no OAuth, no JWT.** API keys only. Simpler attack surface; matches the scale.

## Backwards-compatibility

Critical: **the system MUST keep working without keys.** The local-API path (`getPayload({ config })`) used by the marketing site's Next.js pages doesn't go through HTTP — it bypasses auth entirely. So `/`, `/blog`, `/consulting`, `/work` stay green.

The MCP server's behavior depends on `PAYLOAD_API_KEY`:
- **Unset (today's state):** anonymous HTTP. Public-read endpoints work (`/api/voice/*`, `/api/voice-principles`, etc.). Content-pipeline endpoints return 403 (already the case).
- **Set:** authenticated HTTP. Access controlled by the keyed user's role.

So Cindi's `corpus_capture` MCP tool starts failing as soon as we tighten access — until Josh issues a key for the Cindi user. That's the intentional cliff.

## Threat model (light)

- **Key leakage** — keys are encrypted at rest in Postgres. In transit they're inside Tailscale + HTTPS via Caddy (per ADR 0002/0003). Not invincible; acceptable for the homelab tier.
- **PAYLOAD_SECRET rotation invalidates all keys** (per Payload docs). Treat as a planned operation — regenerate all agent keys after a secret rotation.
- **Key in env files** — `.env.local` is gitignored. Production keys via Infisical, never committed.
- **Role expansion** is operator-only (`users` collection delete restricted). A compromised agent key can't promote itself.

## Open questions

- **observer role.** Real need or speculative? Lean: speculative — drop until we have a use case, but keep the value in the enum so adding it later is non-breaking.
- **Self-update for Users.** Should an agent be able to update their own user record (e.g., change their own description)? Lean: no — the operator owns user records. Tighten if it becomes annoying.
- **Multiple keys per user.** Payload docs don't address. We'll find out when we try to generate a second key on an existing user. Lean: not needed for v1.
- **Audit log.** Should every authenticated request hit a log? Lean: defer. Payload's built-in admin activity log covers most cases; structured agent-action logging is a Phase 2 thing.

## Decision criteria for moving Proposed → Accepted

- Plumbing lands cleanly (Payload `useAPIKey: true`, role field, access helpers, MCP env-based auth).
- `pnpm typecheck` + `pnpm build` clean.
- Existing endpoints still respond as before (public-read still public, no regressions on the marketing site).
- Documented in `docs/how-to/agent-api-keys.md` so Josh can issue keys without re-reading the ADR.

## Ledger entries linking here

- ADR 0001 — phase 5 collections gain role-aware access.
- ADR 0003 — `apps/payload/.env.example` will include `PAYLOAD_API_KEY` and the per-agent variants in workstream 1's updated env contract.
