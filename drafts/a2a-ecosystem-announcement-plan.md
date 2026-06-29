# A2A ecosystem contribution — announcement plan

**Status:** drafted, held for publish. Angle locked, prerequisites identified, full kit drafted.
**Decided 2026-06-29 (Josh):** *contribution-first* angle, *make-it-true-first* sequencing.

**Artifacts (this branch):**
- `a2a-cost-v1-extension-proposal.md` — the upstream keystone, fileable in `a2aproject/A2A`
- `a2a-blog-fleet-telemetry-on-the-wire.md` — canonical blog (held)
- `a2a-announcement-channel-kit.md` — GitHub / HF / X / Reddit / Show HN / Discord / LinkedIn / Substack cuts (held)
- `a2a-phase0-execution-checklist.md` — the cross-repo runbook (license, PyPI, upstream issue, metadata alignment)

This is **not** the A2A migration war-story (that's the live `a2a-fleet-migration-03-to-10`
digest — a different, already-published piece). This is a new piece announcing that protoLabs
*contributes to the A2A ecosystem*: four telemetry extensions we run in production, an
MIT conventions layer, and an upstream extension proposal.

---

## 1. The grounding (what's true, what isn't)

Verified 2026-06-29 across the `a2aproject` GitHub + Linux Foundation docs and our own org.

**A2A the project.** Created by Google, donated to the **Linux Foundation 2025-06-23** as the
Agent2Agent Protocol Project. Governed by an 8-seat hyperscaler TSC (Google, Microsoft, AWS,
Cisco, Salesforce, ServiceNow, SAP, IBM). Spec at **v1.0** (v1.0.1, 2026-05-28). Home:
`a2a-protocol.org`; spec repo `github.com/a2aproject/A2A`.

**The adopters/partners list** (`a2a-protocol.org/latest/partners/`) is 150–300+ orgs, all
enterprise scale. Onboarding is a **gated application form** (`goo.gle/a2a-partner`), not an
open PR. An independent studio is a long-tail community name there, not a governance partner.

**The sanctioned contribution lane** is the **AgentExtension governance lifecycle**: propose via
issue (abstract + motivation + draft spec) → maintainer sponsorship → `experimental-ext-` repo →
TSC graduation vote → official (`a2a-protocol.org/extensions/` URI). Third parties may also just
*self-host* an extension spec at their own URI and ship it as a normal package — no need to be
"official." The post-1.0 roadmap explicitly invites extensions, conformance tooling (TCK/Inspector),
SDK work, and samples.

**What we can truthfully claim today:**
- We run a real **A2A 1.0 fleet** — 8+ org repos on the `protoAgent` template (jon, protoTrader,
  gina, protoVoice, ORBIS delegation, the portfolio PM), fronted by the protoWorkstacean gateway.
- We open-sourced a **conventions layer**, mirrored in two languages: `protolabs-a2a` (Python,
  v0.2.0) and `@protolabs/a2a` (TS, v0.1.0, in protoWorkstacean), thin wrappers on the canonical
  SDKs (`a2a-sdk`, `@a2a-js/sdk`).
- We define **four custom extensions**, self-describing, emitted in prod:
  - `cost-v1` — `application/vnd.protolabs.cost-v1+json` — token usage, durationMs, costUsd, success.
  - `confidence-v1` — model self-assessment `{confidence, explanation?}`.
  - `worldstate-delta-v1` — state changes `{deltas:[{domain, path, op, value}]}`.
  - `tool-call-v1` — raw tool invocation records `{toolCallId, name, phase, args?, result?}`.
- **protoAgent ships the proof:** a full A2A 1.0 server (JSON-RPC + SSE + task lifecycle + push +
  well-known agent card), **runtime emission of `cost-v1` + `confidence-v1` on every task**, and
  A2A cross-agent delegation (`delegate_to` over a2a/openai/acp).

**What we CANNOT yet claim (and why each gates the post):**
- "Helping move the spec forward" — **zero** upstream PRs/issues from the org or its members to
  `a2aproject`. Aspirational until we file one.
- "MIT, free to fork" — `protolabs-a2a` has **no LICENSE file** (all-rights-reserved by default).
- "Install it" — **not on PyPI**, git-URL install only; no GitHub release.
- "Partner" — overstates an LF community listing. Use "contributing to the ecosystem," never
  "partnered with A2A."

---

## 2. The angle (locked)

> **We put fleet telemetry on the protocol, not a side channel. Four A2A extensions, running in
> production, proposed upstream. The conventions layer is MIT — fork it.**

Leads with the work (V7), names specifics (V1), patterns-to-steal not products (P7), de-centers
the founder (P6). The adopters listing is a **footer**, not the headline. We announce a
*contribution*, not a partnership.

---

## 3. Sequence — prerequisites gate the publish

**Phase 0 — make it true (other repos; blocks everything).** Each is a real action, not copy.

| # | Action | Repo | Makes claimable |
|---|---|---|---|
| 0a | Add `LICENSE` (MIT) to `protolabs-a2a` + confirm `@protolabs/a2a` license | protolabs-a2a, protoWorkstacean | "MIT, fork it" |
| 0b | Publish `protolabs-a2a` to PyPI + cut a GitHub release (v0.2.0 → tag) | protolabs-a2a | "install it" |
| 0c | **Open the upstream extension proposal issue** in `a2aproject/A2A` (start with `cost-v1`: abstract, motivation for why core can't carry per-task cost, the draft DataPart spec, link the prod reference impl in protoAgent) | a2aproject/A2A | "proposed upstream / contributing to the spec" |
| 0d | *(optional, same wave)* Submit `goo.gle/a2a-partner` so the listing is in flight | — | adopters-list footer |

**Phase 1 — publish the canonical piece.** Blog post (source of truth) once 0a–0c land.

**Phase 2 — distribute (drip, per content-strategy §5).** Channel kit below, staged + held like
the WebMCP kit; release across days, not a launch-day burst.

---

## 4. The piece (blog — canonical, P2 "show the work" + P3 "open-source pattern")

Working titles (pick at draft time): *"Fleet telemetry belongs on the A2A wire"* ·
*"Four A2A extensions, running in production"* · *"We put cost and confidence on the protocol."*

Outline:
1. **The side-channel problem.** Agent telemetry (cost, confidence, state deltas, tool calls)
   usually rides a separate observability path. We put it on the A2A wire as extensions instead —
   one less infrastructure dependency, and the telemetry travels with the task.
2. **What an A2A extension is, and the four we run.** Each one specific: MIME type, payload shape,
   what produces it, what consumes it. `cost-v1` / `confidence-v1` / `worldstate-delta-v1` /
   `tool-call-v1`.
3. **Running in production, not a proposal nobody runs.** protoAgent emits `cost-v1` + `confidence-v1`
   on every terminal task; 8+ agents in the fleet speak them; the protoWorkstacean gateway routes
   them. Link the code (the proof).
4. **Proposing upstream.** We opened an issue to propose `cost-v1` via the extension-governance
   lifecycle — why core can't carry it, why telemetry-on-protocol generalizes beyond our fleet.
   Link the issue.
5. **The conventions layer.** `protolabs-a2a` (Python) + `@protolabs/a2a` (TS), thin over the
   canonical SDKs, MIT. Fork it. Patterns to study and steal, not a product to adopt.
6. **Close.** A contribution, not a partnership. The wire is the contract.

Constraints: zero-em-dash, peer-voice (V9), no "excited to announce," numbers carry scope.

---

## 5. Channel kit (one effort, many surfaces)

| Surface | Cut | Notes |
|---|---|---|
| **Blog** | canonical deep-dive | Source of truth. Phase 1. |
| **GitHub** | `protolabs-a2a` README + release notes | The license + PyPI + release *is* content (§2 priority 2). |
| **Hugging Face** | practitioner post | "fleet telemetry as A2A extensions, MIT, runs on llama.cpp-class local agents." Links repo + blog. Surface `huggingface-post`. |
| **X / Twitter** | 3–4 tweet thread | "cost + confidence on the wire" + repo link. One claim per tweet. |
| **Reddit** | submission | r/LocalLLaMA, r/AI_Agents, r/LangChain — extensions + delegation angle. Never spam. |
| **Hacker News** | Show HN on `protolabs-a2a` | Distribution-for-major-releases only (§9). Needs PyPI + license + the upstream issue live first. |
| **Discord** | announcement | Terse, community register. |
| **LinkedIn** | cross-post | Only if it survives the lens. |
| **Substack** | digest cut | Funnels to the blog. |

Pipeline lives in the `publications` collection (the calendar). Seed it like `fusion-gateway.ts`
once copy is approved.

---

## 6. Open questions for Josh

- **Who executes Phase 0?** The license/PyPI/upstream-issue work is in `protolabs-a2a`,
  `protoWorkstacean`, and `a2aproject` — not this repo. I can draft the upstream extension-proposal
  issue text and the LICENSE/release PRs, but execution is cross-repo.
- **Which extension(s) to propose upstream first?** Recommend `cost-v1` alone (cleanest, most
  generally useful, easiest TSC story) rather than all four at once.
- **Adopters form now or later?** Submitting `goo.gle/a2a-partner` is low-cost and can run in
  parallel; acceptance/timing is out of our hands, so it stays a footer regardless.
