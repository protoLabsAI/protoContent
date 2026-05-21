---
name: beads
description: Tracks running work items between sessions using the beads_rust CLI (br). Use for high-level operator + agent work that persists across sessions — voice gates, operational ops, decisions pending, watch items. Architectural/technical state lives in handoffs/ and ADRs, not here.
category: ops
argument-hint: [optional - command to run, e.g. "ready", "list", "create <title>"]
allowed-tools:
  - Read
  - Bash
---

# Beads — running work tracker

studio-brand uses [`beads_rust`](https://github.com/Dicklesworthstone/beads_rust) (the `br` CLI) to track running work between sessions. The beads store lives at `.beads/` in the repo root.

## Default first action

When invoked with no args, run:

```bash
br ready
```

That's the "what should I do next" view — unblocked, actionable issues sorted by priority. Show the output; that's the answer to "where are we at."

## What lives in beads vs. elsewhere

| Kind of work | Lives in | Why |
|---|---|---|
| **ADRs, architectural decisions** | `docs/decisions/NNNN-*.md` | One-time decisions, append-only |
| **Technical project status, handoff snapshots** | `handoffs/NNN-*.md` | Point-in-time complete state for session transitions |
| **Brand commitments, voice rules** | `docs/reference/foundation.md`, `specs/` | Locked source-of-truth |
| **Running operator + agent work, gating items, watch items** | **beads** (`.beads/`) | Stuff that changes between sessions and needs a running tracker |
| **Content ideas / drafts / cuts / publications** | Payload collections (`ideas`, `outlines`, `drafts`, `cuts`, `publications`) | The content pipeline owns content state |

If it's *high-level work tracking for the operator + agent across sessions*, it's a bead. If it's *technical or content state*, it lives in its native place.

## Priority scheme

| Priority | Meaning |
|---|---|
| **0** | Critical — blocks the next milestone (e.g. v0.1 publish) |
| **1** | High — active or imminent |
| **2** | Medium — planned, on deck |
| **3** | Low — backlog |
| **4** | Trivial / parked — held until a specific condition |

## Label scheme

Use labels for category. Standard set:

- `voice-gate` — blocked by voice dialing (Josh's gate)
- `publish-gate` — blocks the v0.1 publish (or a later named milestone)
- `operational` — ops steps (Discord channels, webhooks, secrets, accounts)
- `content` — content-arc work (community gaps, retroactive imports, post production)
- `infra` — homelab / deploy / production stack
- `watch` — waiting on external input (Josh decision, external project, third-party feature)
- `parked` — explicitly held until a specific condition is named

## Common operations

### See what's actionable now

```bash
br ready                       # unblocked, sorted by priority
br list --status open          # everything open
br list --status in_progress   # what's claimed
br list --label voice-gate     # everything blocked by voice
br blocked                     # blocked items with their blockers
```

### Capture a new item

```bash
br create "Set up Discord release channel" \
  -p 1 \
  --type task \
  --labels operational,publish-gate \
  --description "Create #releases-studio-brand; webhook into Infisical project <infisical-project-id>-...; mirror to GH Actions secrets."
```

Use `br q "<title>"` for fast quick-capture when you just want the ID and don't need full metadata yet.

### Move work along

```bash
br update studio-brand-001 --status in_progress
br update studio-brand-001 --priority 0
br dep add studio-brand-005 studio-brand-001   # 005 blocked by 001
br close studio-brand-001 --reason "Done — webhook is in Infisical and mirrored to GH."
```

### Sync to git

```bash
br sync --flush-only           # exports current state to .beads/issues.jsonl
```

`.beads/beads.db` is gitignored (SQLite binary, machine-specific). `.beads/issues.jsonl` is committed — that's the git-friendly export. Cross-machine + cross-session bead state stays in sync via normal git pull/push, plus `br sync` to hydrate the local DB after a pull.

**Always `br sync --flush-only` before committing.** Otherwise the JSONL drifts from the DB and the next clone reconstructs stale state.

## Integration with /standup

When `/standup` runs in this repo, it surfaces beads as a section near the top of the report (after the phase summary). If the standup analysis identifies something that should be a bead but isn't yet, the standup skill creates it before reporting.

Pattern: "what's blocked / who's waiting / what's parked" — all surface from beads. "What we shipped / what works / what's broken in the code" — that's git + endpoints, not beads.

## Setup (one-time per machine)

If `br` isn't installed:

```bash
curl -fsSL "https://raw.githubusercontent.com/Dicklesworthstone/beads_rust/main/install.sh" | bash
```

If `.beads/` is missing locally but tracked in git, just run any `br` command in the repo — the committed `issues.jsonl` rehydrates the local DB.

## Don't

- **Don't track technical / architectural work here.** Those belong in ADRs + handoffs.
- **Don't duplicate Payload content-pipeline state** (Ideas, Drafts, Cuts, Publications). Beads doesn't own content.
- **Don't use beads as a long-form notes destination.** Keep the description terse; link to docs/ADRs for context.
- **Don't forget to `br sync --flush-only`** before committing — JSONL drifting from DB is the main self-inflicted failure mode.

## See also

- [beads_rust](https://github.com/Dicklesworthstone/beads_rust) — the project
- `handoffs/` — technical project state, point-in-time
- `docs/decisions/` — ADRs
- `.beads/issues.jsonl` — the committed export
