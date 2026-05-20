# Build It Faster — podcast talking points

> Technical audience. Productivity / AI / tech / project management. **Framing:** we talk about *patterns* we use, not products we ship. The demo is a walkthrough of how we work and the repo behind it — not a product clip. Products only appear as evidence the pattern produces things.

---

## The 30-second pitch

> protoLabs.studio is a two-person studio that builds patterns for shipping LLM-agent experiments. We use them ourselves — agent fleets running on a Kanban board, voice as code, antagonistic review, capture-for-fine-tuning. The patterns are open source. The experiments are what comes out of them.

The frame: **we're not here to pitch a product. We're here to show how we work and let you steal what's useful.**

---

## Pattern #1 — Antagonistic review

**The lever**: split your agent's writer + reviewer into two separate processes. Same model, different system prompts, no shared state.

**Why it matters**: a single agent writing and reviewing its own work shares blind spots with itself. We measured this — about a third of merged PRs from a single-agent loop carried defects the same agent had been asked to catch. Splitting the roles pushed our median feature time up ~30% but cut silent failures by ~4×. Net throughput went up because we stopped cleaning up after invisible problems.

**Steal it**: anywhere you've got "an agent that checks its own output" — split it. The implementation is two processes, two prompts, a queue between them. Half a day of work.

---

## Pattern #2 — Spec-driven everything

**The lever**: anything you'd write as a "config file" or "style guide" or "policy doc" — express it as a JSON Schema + concrete instances + a small typed library that loads them + an HTTP API that serves them. Then every consumer (agents, tools, harnesses) reads the live version.

**Why it matters**: prose docs drift, code embeds assumptions, and "the source of truth" becomes whoever asked last. A schema is testable, version-controlled, diffable. The API means every consumer always reads the current version. Brand drift, policy drift, config drift — all become `git diff` instead of vibes.

**Steal it**: it's a four-layer pattern. `schemas/` → `specs/` → `<domain>-core` (Python lib mirroring schemas via Pydantic) → `<domain>-server` (FastAPI). We adopted it from decision-record / protoLedger; works for voice, products, content templates, anything where "configuration wants to be testable."

---

## Pattern #3 — Voice as code

**The lever**: brand voice and tone aren't a Notion doc — they're a queryable system. Voice principles, lexicon, per-surface templates all in JSON. Composes into a system prompt your agent loads before drafting.

**Why it matters**: "voice as a vibe" doesn't survive a team of more than one person, let alone agents. The moment a second contributor (or a fleet of them) drafts copy, undocumented voice becomes drift. Schemas + a renderer + an API mean every consumer pulls the live voice; brand updates ship like code, with diffs.

**Concrete number**: our voice-as-code system has 14 principles, 51 lexicon entries, 11 surface-specific templates. Any tool calling our server gets a fully-composed system prompt back in one HTTP call. The system prompt for a Twitter post and the one for a release note differ automatically based on the `surface` parameter.

**Steal it**: literally any organization with a brand or a style guide. The implementation took us about a day and a half once the schema was right.

---

## Pattern #4 — Capture-as-default

**The lever**: every AI drafting endpoint returns a `draft_id`. When the human edits and accepts the final version, post the final + `draft_id` back. The server pairs them into a training-data record: `previous_output` (AI draft) + `output` (human-final), with the voice config revision attached.

**Why it matters**: every on-brand draft we ship is potential fine-tuning signal. Capture cost is near-zero; re-creation cost later is the months you spent producing the content. The DFT thesis (distribution fine-tuning vs SFT) needs distribution-level data — and you only get distribution if you bank as you work.

**Steal it**: it's the same shape as analytics events, but for content. Producer emits an event, server appends a JSONL line, you slice it later. Don't wait until you "need to fine-tune" — by then you've lost six months of signal.

---

## Pattern #5 — The dark factory

**The lever**: a Kanban board, an agent fleet that runs continuously, and auto-mode that pulls features off the backlog. Agents write code, open PRs, review each other, merge. The humans set direction and ship taste; the agents handle coverage.

**Why it matters**: the bottleneck on small teams isn't talent — it's *coverage*. Someone has to be in the loop for every PR. Agents are good at coverage; humans are good at taste. The dark factory framing is borrowed from industrial engineering — lights-out manufacturing where the work happens without humans in the room. Apply it to a dev loop and a two-person team can ship at the pace of a five-person team.

**Steal it**: this one is bigger — a real agent orchestration system. We open-sourced ours (`protoMaker`). If you don't want to adopt that, the pattern is reproducible with any agent framework: a queue, a board, two roles (writer + antagonistic reviewer), and a merge gate.

---

## Defendable positions (debate hooks)

- **The indie studio is the right shape for AI-native products in 2026.** Not the SaaS startup, not the lone creator. A team of 2–4 with taste and a portfolio of weird things beats a venture-funded "AI X" platform for the next few years. The platforms win their niche; the studios define what the technology is *for*.

- **Single-agent loops have a ceiling and most people are already at it.** If you haven't split your writer and reviewer into separate agent processes, you're capping your throughput on silent failures. The failure mode is invisible — that's the worst kind.

- **Open source the tools, sell the things you build with the tools.** Selling agent toolkits in 2026 means competing with the foundation labs. Selling things you can only build because you have the toolkit means competing with people who don't.

- **Voice as a vibe doesn't scale past one person.** The moment you have a co-founder, a contributor, or an agent producing content, voice drifts. Make it testable.

- **Capture training data from day one, even if you'll never fine-tune.** The cost of capture is near-zero. The cost of re-creating signal later is months of work you can't get back.

---

## The "what do you mean by…" reference (in case the host pushes)

- **Pattern, not product** — we're talking about *how* we build, not *what* we ship. The repo is the artifact; the experiments are evidence the pattern works.
- **Antagonistic review** — splitting writer and reviewer into two agent processes with the same model but different system prompts. Reviewer is instructed to *find problems*, not validate.
- **Dark factory** — industrial term for a lights-out, fully-automated factory. We use it for the agent fleet running the dev loop.
- **Voice as code** — brand voice stored as JSON schemas + concrete specs + an HTTP API. Composes into a system prompt per content surface.
- **Surface** — a content type with its own rules: Twitter post, release notes, YouTube intro. Each has a JSON spec; an agent calls `/v1/voice/context?surface=…` and gets the right voice rules back.
- **Capture-as-default / DFT** — banking AI-draft + human-final pairs as preference data, every time. Distribution fine-tuning is the eventual target: training the *distribution* of model outputs to match human, not per-sample matching, which kills SFT tells like the em-dash and "it's not X, it's Y."
- **Spec-driven monorepo** — `schemas/` (JSON Schema), `specs/` (concrete instances), `<domain>-core` (Python lib), `<domain>-server` (FastAPI). Adopted from the decision-record / protoLedger pattern.

---

## The walkthrough — what to show if there's screen-share

**The repo IS the demo.** No product clips.

1. **Open the studio-brand repo.** Show the four directories that tell the whole story: `schemas/`, `specs/`, `packages/`, `docs/`. "These four directories are the entire pattern."
2. **Open `schemas/voice/principle.schema.json`.** 30 seconds: "This is the contract — what shape a voice principle must take. Hand-written JSON Schema, draft-07. Every consumer in any language validates against this."
3. **Open `specs/voice/principles.json`.** "Concrete data. 14 voice principles right now. Editing this is how the brand voice changes — diff this file and you see the brand drift."
4. **`uv run voice-server`** in a terminal pane. **`curl /v1/voice/context?surface=release-notes`** → the composed system prompt comes back as plain text. "This is what an agent loads before drafting a release note. The whole voice — principles, lexicon, surface-specific rules — in one request."
5. **Open the repo in Claude Code.** Show the MCP server registering. Ask Claude: "What voice surfaces do we have?" Watch it call `mcp__studio_brand__voice_surfaces`. "Every agent in the studio gets this for free. Voice in, content out, signal banked."
6. **Open `protoMaker` (if there's time).** Show the Kanban board. If auto-mode has run overnight, show the agents picking features off the backlog. "This is the dark factory. Two people did not do this."

**Total walkthrough: ~5–7 minutes if pressed, can stretch to 15 with discussion.**

---

## Questions to bounce back to the host

- "What patterns are *you* seeing land for the indie/small-team builders right now? We've got our four; I'd love yours."
- "Where do you draw the line between agents that ship work and agents that just simulate productivity? We've got a take, but I'm curious yours."
- "If you had to name one practice that separates teams getting real lift from AI vs the ones running in place — what is it?"

---

## Off-limits / be careful

- **Don't pitch products.** Mention PilotProtocol or MythXEngine only as *evidence the pattern produces things*, never as a thing to try. If asked "what should I check out?" → "fork the studio-brand repo and steal the patterns." Repo > product.
- **Don't say `Automaker`** externally. Internal codename; the public name is **`protoMaker`**.
- **Don't reference `proto-labs.ai`** — internal infra, not public.
- **Don't lead with agent personas** (Quinn, AVA, etc.) — internal protoMaker concerns, deliberately out of scope for the brand.
- **Banned phrases under any pressure**: "AI-powered," "supercharge," "10x," "revolutionary," "cutting-edge," "next-gen," "the future of," "we're excited to announce." If you catch yourself reaching for one, the sentence underneath needs a number or a name.
- **No founder-cosplay**: no "three years deep in agentic AI," no "I built a fleet of agents in a weekend." De-center the founder is locked (north-star P6). The work is the lead; the bio is not.
- **No "anyone can do this with AI now"** — techbro trap even when accidentally true. The interesting claim is *how* we did it, not that AI lets anyone do anything.
- **Gnostic Humor** is Josh's partner. Name them if relevant; don't speak for them.

---

## Tagline (closer)

> **We build systems that build themselves.**

Sentence-leading capitalization, period at the end. Don't deform it.

---

## If the host asks "what's next?"

> Four things in flight:
> 1. PilotProtocol replay viewer to public release — make it forkable.
> 2. MythXEngine generating worlds end-to-end from a prompt.
> 3. Open-sourcing the studio-brand voice system as a plugin pattern other studios can adopt.
> 4. A first attempt at distribution fine-tuning on the corpus we've been banking.

Honest "couple weeks, couple months" only. "By next quarter" is a trap.

---

## Show notes — drop these in afterward

- `github.com/protoLabsAI/studio-brand` — the voice + content system (Patterns #2, #3, #4 live here)
- `github.com/protoLabsAI/protoMaker` — the dark factory (Pattern #5)
- `github.com/protoLabsAI/protoLedger` — the decision-record pattern we adapted (Pattern #2's lineage)
- `rosmine.ai/2026/05/18/fixing-llm-writing-with-distribution-fine-tuning/` — the DFT thesis Pattern #4 banks for
