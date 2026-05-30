# Handoff: design system shipped, docs site live, content + research engine built

**Date:** 2026-05-29
**Handoff Number:** 005
**Predecessors:** [004-voice-v4-and-live-deploy.md](004-voice-v4-and-live-deploy.md)

---

## Overview

A long, broad session. Where 004 left off (voice v4.0 live, content-intake serving), this one built out the **substrate around the content system**: a shipped design system + Storybook, a brand-themed VitePress docs site on GitHub Pages, the marketing site migrated onto the component lib, a security-hardening pass, a multi-modal idea miner, and — the through-line — a **deep-research engine** (gap-filling research as both a Claude workflow and a built-in LangGraph graph) wired toward a content flywheel. Three on-brand blog drafts landed in the pipeline along the way, dialed against the voice live.

~26 PRs merged in protoContent (#36–#61) plus cross-repo work (ORBIS, pwnDeck, homelab-iac, Linear).

## Current state — what's live

`stacks/studio` on ava; `studio-payload` runs current `main`.

- **Marketing site** (protolabs.studio) — migrated onto `@protolabsai/ui` (token-driven components), readability-tuned, ORBIS surfaced + linked to `orbis.protolabs.studio`. Security-hardened (real OG URLs, security headers, GraphQL complexity cap, sitemap). DMARC live (`p=none`).
- **Storybook** — `storybook.protolabs.studio` (CF Pages, auto-deploys on `packages/ui` changes). 23 component primitives + an Introduction landing.
- **Docs site** — `protolabsai.github.io/protoContent` (GitHub Pages, auto-deploys), brand-themed via `@protolabsai/vitepress-theme`, full branded shell (favicon + OG cards). Set as the repo homepage.
- **Idea pipeline** — **105 Ideas** in prod (19 studio repos batch-mined + a YouTube talk; fork/vendored noise removed). **3 blog Drafts** in the `drafts` collection (see below).
- **Deep-research engine** — built-in LangGraph `gap-research` (runtime-independent: gateway + Tavily), proven + convergence-tuned; `digest-research` harness feeds it into the miner.

## Shipped this session (by thread)

**Design system + Storybook + marketing migration**
- #36–#39 — fixed the payload **Docker build** (root cause chain: gitignored `dist/` tokens → `.dockerignore` bare `dist` → workflow path filter → builder copying `node_modules` for the wrong packages). Final fix: **install the workspace in place in the builder** (#39).
- #40–#41 — `@protolabsai/ui` primitives (Hero, Steps, Checks, PostList, Prose, …); migrated home/work/consulting/blog onto them; stripped dead CSS.
- #42–#44 — Storybook → CF Pages (`protocontent-storybook`), CI deploy, landing page.
- #52–#55, #53 — VitePress docs site + `@protolabsai/vitepress-theme` (token-driven), how-to, branded shell.
- #54 — **readability pass at the token source**: `fgMuted` #8b8b94→#a1a1aa, new `font.weight.body=440`, eyebrow weight 500. One source → marketing + docs + Storybook + UI.

**Hardening (protopen audit #46)**
- #47 — F1 GraphQL `maxComplexity` cap, F3 og:image (runtime `SITE_URL`), F5 security headers, F6 sitemap. DMARC added via DNS API. **DNSSEC → Linear JOSH-403** (needs registrar). protopen audit was largely valid (F1 overstated, F6 half-wrong).

**Idea miner (multi-modal)**
- #48–#51 — `digest-repo` / `digest-media` (rabbit-hole `rh` ingest, incl. YouTube via yt-dlp captions) / `mine-from-digest` (in-container, gateway). #50 how-to.
- #57 — vendored the **rabbit-hole skill**; `rh` CLI set up on ava.
- #58 — `digest-github` / `digest-huggingface` / `sources.config.json` (harvested from protoResearcher).

**Deep-research engine + content flow**
- #59 — Claude Code `gap-research` workflow (`.claude/workflows/`).
- #60 — **built-in LangGraph `gap-research`** (`apps/payload/src/research/`) — plan → parallel search → reflect/gap-fill loop → synthesize. Runtime-independent.
- #61 — `digest-research` harness (research → grounded Ideas) + per-round logging + **convergence fix** + `docs/how-to/deep-research.md`.

**Voice**
- #45 — encoded five tells from a live dialing round: `vary-connectives`, `name-the-specific`, em-dash caveat, no revelation-hook cliché, no colon-label signposts.

**Cross-repo:** ORBIS #153 (dead `protolabsstudio/ORBIS` links → `protoLabsAI/ORBIS`, wordmark) + #154 (deferred accent note); pwnDeck #65 (console subtitle legibility rec); Linear JOSH-403 (DNSSEC).

## Content drafts in the pipeline (`drafts` collection)

All AI-drafted, dialed against the voice live, awaiting outline→cut→publish:
1. **#1 — "Staying in charge of a fleet that ships faster than you can read"** (the dark factory / human-in-the-loop).
2. **#2 — "Most agent deep research stops one pass too early"** (the gap-fill loop).
3. **#3 — "Why our docs have exactly four folders"** (Diátaxis + agent-written docs).

## Key decisions

- **Jon/Cindi stay canonical here.** A harvest workflow over protoMaker + protoResearcher confirmed this repo's skills are the richest (locked brand, V1–V9/P1–P8, surfaces, domain model). protoMaker's gtm-specialist is a pre-lock ancestor. Sync flows OUT to `studio-brand` (a stale clone still listing protoPatch), never in.
- **Own the research patterns, don't depend on the rabbit-hole runtime.** Two `gap-research` implementations (Claude workflow + LangGraph built-in), both independent of rabbit-hole's streamText runtime. Keep them in sync.
- **One token source.** All brand surfaces (marketing, docs, Storybook, UI) map to `@protolabsai/design` `--pl-*`. Readability/brand changes happen there once.
- **ORBIS keeps its own look** (emerald accent, the orb's palette) — it's ~80% on-brand already; only the dead links + wordmark were fixed. A token migration would flatten its identity (#154 deferred).

## Gotchas / learnings (the load-bearing ones)

- **Gateway auth:** the LiteLLM gateway (`api.proto-labs.ai/v1`) needs **`GATEWAY_API_KEY`**, NOT a raw `OPENAI_API_KEY`, and only allows the **`protolabs/*` model aliases** (`smart`/`fast`/`reasoning`) — set `RESEARCH_MODEL`/`NOTES_REWRITE_MODEL=protolabs/smart`.
- **Miner runs in-container:** `mine-from-digest` / the LangGraph runner need the prod DB + gateway env → run via `docker exec studio-payload` or `infisical run`. `mine-idea.ts` writes to a LOCAL sqlite unless `DATABASE_URI` is set — the ~58 early-mined Ideas were lost this way.
- **Curation = ownership, not fork-status:** mine repos that are OURS (incl. forks we took over — protoCLI, protoWorkstacean), NOT vendored pkgs (protoPatch = Steinberger's) or upstream forks with zero Josh commits (chatGPT-discord-bot = Zero6992's). 10 mis-mined Ideas were deleted.
- **Secrets live in Infisical, not env:** `~/.zshrc` no longer hardcodes keys (loads from `<infisical-project-id>/prod` at shell start). The CF Pages CI token is `CLOUDFLARE_PAGES_API` in `<infisical-project-id>/**dev**`. Shell-env tokens go stale.
- **Docker builds don't replicate CI** — confirm image builds on Actions, not locally.
- **Test the loop, not just the run:** the LangGraph gap-research's first "test" (`maxRounds=1`) never exercised the loop. A proper multi-round test exposed it re-asking reworded gaps; the fix (reflect sees the asked list) makes it self-terminate with `sufficient=true`.

## What's next

- **Run the content flywheel once end-to-end:** a real topic → `digest-research` → grounded Ideas in prod (the demo the harness was built for).
- **Optimization #2 for gap-research:** a sufficiency threshold (stop at N high-confidence findings covering the sub-questions) + source-quality weighting (chase weak coverage, not just uncovered angles).
- **Move a draft toward publish:** the 3 drafts are dialed; promote one through outline→cut→publish (first-publish gate `studio-brand-3qx`).
- **More custom workflows** (`.claude/workflows/README.md` candidates): `claim-check`, `source-gap`, `topic-brief`.
- **Operator-owned, still open:** voice-dial gate `studio-content-149`; DNSSEC (JOSH-403); convert homelab-iac (#124) + rabbit-hole.io (#330) docs to the shared VitePress theme; rotate the `ANTHROPIC_API_KEY` that leaked into a transcript during recon.

## Where to read more

- `docs/how-to/{mine-content-ideas,deep-research,brand-a-vitepress-site}.md` — the new recipes
- `.claude/workflows/README.md` — the two gap-research implementations + the flywheel
- `apps/payload/src/research/gap-research.graph.ts` — the LangGraph engine
- `apps/payload/src/scripts/digest-*.{mjs,ts}` — the miner adapters
