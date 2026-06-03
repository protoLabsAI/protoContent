# 0005 — ORBIS as the first paid product: open source + convenience license

**Status:** Accepted (model decided; pricing + delivery pending Josh)
**Date:** 2026-06-03
**Decider:** Josh
**Drafter:** agent, brand session
**Relates to:** [foundation.md v5.0](../reference/foundation.md) (P8 open core, paid edges) · [ADR 0001](0001-payload-cms-and-ts-consolidation.md) · [portfolio.md](../explanation/portfolio.md) (domain model — ORBIS is the first Experiment→Product graduation)

## Context

[v5.0](../reference/foundation.md) flipped the studio's monetization from "money is voluntary" to **open core, paid edges** (P8): the core stays MIT/forkable and is never paywalled; revenue comes from the edges built on top, and *the canonical paid edge is convenience — "you can always fork the substrate; what's paid is the convenience."*

ORBIS is the **first Experiment→Product graduation** (2026-06): a local-first, Apple-Silicon-first realtime voice pipeline that is also an A2A client (delegates work into the agent fleet). Graduating it to Product left one open question in `portfolio.md`: *which paid layer does ORBIS lead with — hosted? premium features? PWYW?*

This ADR answers it. It also makes ORBIS the **reference implementation of P8** — the cleanest possible statement of the v5 model, so future products have a pattern to copy.

## Decision

**ORBIS ships open source (forkable), and the only paid thing is a one-time lifetime license for the prebuilt download.**

- **Open core — free, forever.** ORBIS is open-source. Clone it, build from source, and you get **everything**: the full range of viz presets *and* the palette editor (create / edit / save custom palettes for the variants). No feature is withheld from the source build. The core is never paywalled — anyone who can be bothered to compile gets the whole thing for free.
- **The paid edge — a one-time lifetime license.** For people who'd rather not build from source, the site sells a **lifetime license** to the **prebuilt, signed/notarized download**. The license unlocks the same full range of viz presets and the same palette editor — it is the *convenience* of a ready-to-run binary, not access to features the source build lacks.
- **It is not microtransactions.** One-time, lifetime, flat. No subscription, no per-preset purchase, no loot boxes, no rotating/limited-time drops, no FOMO timers, no pay-to-win (there is no "win"). Buy once, own it.
- **The viz presets + palette editor extend the studio's existing palette system.** They build on the OKLCH token/palette infrastructure already in the repo (`@protolabsai/design`, `visual-identity.md`) — the same `oklch(...)` variant approach the brand uses. ORBIS's editor is "the studio's palette strategy, handed to the user."

### Why the convenience is real (not a fake gate)

ORBIS is **Apple-Silicon-first**. On macOS, building from source and self-signing/notarizing a binary is genuine friction — Gatekeeper, the toolchain, the notarization dance. The paid download is **signed, notarized, and ready to run**. That is a substantive convenience worth paying for, which is exactly why the gate is honest: the free path is real and complete, and the paid path saves real work.

## Pressure-test against the locked brand (v5.0)

| Commitment | Verdict |
|---|---|
| **P8 — open core, paid edges** | ✅ Core is open + forkable; the paid edge is convenience. The core is never paywalled. This is the *textbook* P8 case. |
| **P8 — no compulsion** | ✅ One-time lifetime license. No microtransactions, subscriptions, loot boxes, scarcity, or FOMO. The thing v5 still rejects is entirely absent. |
| **P7 — experiences ship as products** | ✅ ORBIS is the productized experience; the underlying patterns stay open. |
| **P2 — honesty about limits** | ✅ Required: the sales page must say *"build from source for free"* out loud. Hiding the free path would make the gate dishonest. |
| **The bet — "all open"** | ✅ Strengthened, not weakened. ORBIS being open-source adds a node to the open ecosystem instead of being a closed exception. |

**The accepted tradeoff:** revenue is "soft" — anyone can fork past the license and get everything free. That is not a bug; it is the brand. We sell convenience and support to people who value them, and the honesty *is* the marketing. If softness ever becomes a problem, the answer is to make the convenience better (more platforms, better installer, faster updates), never to cripple the source build.

## Surfaces

- **Sells on a `sales-page`** (the paid voice surface added in voice-playbook §3.12 / `specs/voice/surfaces/sales-page.json`). The page leads with what the buyer can do, names the price plainly, and states the build-from-source-free path explicitly.
- **No `course-lesson` involvement** — ORBIS is a product, not a course. (The course remains a separate, later, higher-risk option per the first-paid-product evaluation.)

## Consequences / what this touches

- **The ORBIS repo goes public + open-source** (currently `private`). This is the load-bearing prerequisite; until it's public, the model can't ship.
- **A signed/notarized macOS build + a license/download flow** on the marketing site. Build pipeline + license issuance + gated download.
- **`products.md` + `portfolio.md`** ORBIS rows updated to reflect: open-source (planned/in-progress), monetization = lifetime convenience license.
- **Pricing is not set here** — "lifetime license" is decided; the number is Josh's call (see open questions).

## Open questions

- [ ] **Price point** for the lifetime license. (Operator's call. A single honest flat number; no tiers, no anchor-discount theater per v5.)
- [ ] **License/download delivery** — store + entitlement check + signed-build distribution. Build vs buy.
- [ ] **Does the license also cover update delivery** (auto-update of the signed build), or is that orthogonal?
- [ ] **Support scope** for license holders — what a Product "gets a roadmap + support" actually means here (the other half of the graduation, per portfolio.md).
- [ ] **Timeline** — when does ORBIS go public, and does the license launch with it or after?
