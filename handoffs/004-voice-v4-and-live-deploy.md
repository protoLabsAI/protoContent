# Handoff: voice v4.0 + live staging deploy

**Date:** 2026-05-29
**Handoff Number:** 004
**Predecessors:** [003-v0-1-ready-and-deploy-prep.md](003-v0-1-ready-and-deploy-prep.md)

---

## Overview

This session took the system from "deploy-ready in design" to **deployed and serving on the ava staging node**, and reworked the voice from a near-all-negative spec into **v4.0** — adding the generative half plus an evidence-based AI-anti-pattern layer. Eight PRs landed across two repos; the studio-payload container now runs the current `main` and serves v4.0 voice + a live fleet-intake endpoint.

The voice rework was operator-driven and corrective: an initial round of samples was rejected ("that voice sucks"), which surfaced that the locked voice was defined almost entirely in the negative. A deep-research pass (primary sources: Science Advances 2025, PNAS 2025, Cell *Patterns* 2023, CHI 2026) produced a cited catalog of AI-writing tells + positive techniques, reconciled with the operator's hard priors (**no staccato, no founder-flex, substance-forward/sharing**).

## Current state — LIVE on staging

`stacks/studio` runs on the ava node (Docker). `studio-payload` is on image `64a9f0e` (current `main`).

- **Voice v4.0 is served** over `/api/voice/*` — 20 principles (V1–V12 + P1–P8), 87 lexicon entries (incl. 22 `ai-tell`), 9 style rules, 11 surfaces. Verified live.
- **content-intake (#12) is live + verified** — `POST /api/content-intake` → `201 created` / idempotent `200` / `401` bad key. `intake_key` column added by migrate-on-boot; `CONTENT_INTAKE_API_KEY` wired from Infisical.
- **11-idea backlog** seeded into the staging pipeline (`ideas` collection).
- **Public org profile** (github.com/protoLabsAI) rebranded to v4.0 + banner hosted in `protoLabsAI/.github`.

## Shipped this session (merged)

| PR | Repo | What |
|---|---|---|
| #15 | protoContent | content-intake endpoint (`/api/content-intake`, #12) |
| #16 | protoContent | **voice v4.0** — V10–V12, `ai-tell` lexicon, em-dash cap, `voice-anti-patterns.md` |
| #17 | protoContent | Postiz provider passthroughs + `docs/how-to/setup-postiz.md` |
| #18 | protoContent | idea backlog seed, content-strategy v1.3, org README v4.0 draft |
| #20 | protoContent | editorial-calendar CLI (`src/scripts/calendar.ts`) |
| #21 | protoContent | `ideas.intake_key` migration (#12 follow-up) |
| #22 | protoContent | platform-spine map in portfolio.md (#19) |
| #23 | protoContent | org-README numbers (GitHub aggregates) |
| #120 | homelab-iac | Postiz social-provider OAuth creds |
| #121 | homelab-iac | `CONTENT_INTAKE_API_KEY` env on payload |
| #1 | .github | org README v4.0 + banner (public profile) |

Issues closed: #1 (libsql — resolved by the deploy), #14 (throwaway), #19 (spine doc).

## Key decisions

- **Voice v4.0 = complete, don't revert.** Keep the rebrand's posture-drops; add the missing *generative* half (lead-with-what-we-learned, vary-for-meaning, no-AI-tells) from real research. `docs/reference/voice-anti-patterns.md` is the cited source; the `ai-tell` lexicon list is **living** (markers drift). foundation.md → v4.0.
- **Optimize for good prose, never for beating detectors** (they're unreliable + a moving target). Em-dash: cap near human rate, don't ban.
- **content-intake contract** (for the protoWorkstacean caller): `POST /api/content-intake`, `X-API-Key: <CONTENT_INTAKE_API_KEY>`, body `{source, headline, whatHappened?, links?, suggestedSurface?, occurredAt?}`. Idempotent on `source|firstLink`.
- **Platform spine** (portfolio.md): protoWorkstacean orchestrates → protoMaker executes → protoCLI supplies `@protolabsai/sdk` → protoAgent fleet → homelab-iac deploys → protoContent owns story.
- **Local dev quirk:** `next dev --turbo` doesn't register Payload's `/api` routes (serves admin shell). Prod (standalone) is fine. Don't run dev servers on the staging box.

## Remaining / next leg

**Operator / accounts (not blocking, teed up):**
- **Social channels** — create dev-apps per `docs/how-to/setup-postiz.md` (Bluesky first, zero config), set provider secrets in Infisical, connect in Postiz, then `POSTIZ_API_KEY` + surface→integration mapping. Then content can actually cross-post.
- **`PAYLOAD_API_KEY`** — create an operator/Cindi user in `/admin`, issue the key (arms the reconcile cron + MCP). Bead `studio-content-1d8`.
- **Voice gate (`studio-content-149`)** — v4.0 is built + live; lifting the gate to open content authoring is the operator's call.
- **Matt** — pull `CONTENT_INTAKE_API_KEY` into the workstacean caller, fire the fleet round-trip, then close #12.

**Agent-doable follow-ups:**
- Sync foundation §6 prose to enumerate V10–V12; re-derive surface `off_voice` examples to include AI-tell failures.
- Sync `products.md` repo descriptions to the corrected spine framing (#19).
- **Substack/old-content ingestion machine** (designed, not built) — pull the real essays into the corpus as the voice reference + Phase 9 backdated content. Bead `studio-content-3ux`.
- Refresh org-README numbers periodically (rough GitHub aggregates; edit the draft in `docs/external/github-org-readme.md`, re-sync to `.github`).

**Watch items:**
- `studio-brand-247` — rotate Discord webhook + gateway key (terminal exposure 2026-05-21), still open.
- Orphaned `next` processes on the staging host resist `pkill` (Operation not permitted) — cosmetic; a reboot clears them.

## Key files (new/changed this session)

- `docs/reference/voice-anti-patterns.md` — cited AI-tell catalog + positive techniques (the research artifact)
- `specs/voice/{principles,lexicon,style}.json` — v4.0 (V10–V12, `ai-tell`, em-dash cap, `no-ai-tells`)
- `apps/payload/src/endpoints/contentIntake.ts` + `collections/Ideas.ts` (`intake_key`) + `migrations/20260529_040000_idea_intake_key.ts`
- `apps/payload/src/scripts/{seed-ideas,calendar}.ts`
- `docs/how-to/setup-postiz.md` · `docs/external/github-org-readme.md` · `docs/explanation/portfolio.md` (spine) · `docs/explanation/content-strategy.md` (v1.3)
- `stacks/studio/*` (both repos) — Postiz provider creds + content-intake key

## State at handoff
- contentMachine `main` clean; 0 open PRs (protoContent + homelab-iac); #12 open by design.
- studio-payload healthy on `64a9f0e`; v4.0 + content-intake verified live.
