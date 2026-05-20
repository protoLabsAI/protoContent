# Build It Faster — podcast talking points

> Technical audience. Productivity / AI / tech / project management. Draft is voice-aligned; keep tight, lead with specifics, no manufactured enthusiasm.

---

## The 30-second pitch (use when asked "what do you do?")

> protoLabs.studio is a two-person indie studio building AI-agent experiments — games, simulators, tournaments. We ship them using a fleet of agents we built to handle our own dev work. The agent fleet is open source. The experiments are what we sell.

Variant if they want the productivity hook up front:

> Two people. We ship more projects than two people normally can because we built ourselves a dark factory — a fleet of LLM agents running on a Kanban board, picking up features, opening PRs, reviewing each other. The factory is open source. The games are the product.

---

## Anchor stories (lead with these — concrete + numbers)

### 1. The single-agent ceiling — 14m → 9m, but only after a split

We started with the obvious setup: one agent writes the code and reviews its own PR. Median feature-to-merge time was 14 minutes — fast. The failure mode was invisible: about a third of merged PRs had defects the same agent had been asked to catch. The writer and reviewer shared blind spots because they shared a process.

Fix was antagonistic review: split the roles into two agent processes. Same underlying model, different system prompts, no shared state. Median time went *up* to 19 minutes per feature. Failed-review rate dropped from ~30% to ~8%. Net throughput went up because we stopped having to clean up after silent failures.

**Takeaway for the audience**: if your agent loop has a self-review step, split it. The cost is 30% more agent time; the win is 4× fewer silent failures.

### 2. The dark factory — making 2 people ship like 5

protoMaker is our dev loop. Kanban board, agent fleet, auto-mode that picks up features off the backlog and merges them. It runs nights, weekends, and during meetings. Two flagship experiments shipping in parallel: **PilotProtocol** (mechs on a hex grid, moves chosen by LLM agents reasoning in real time, with a click-through replay viewer) and **MythXEngine** (AI-driven TTRPG world generator — map, factions, NPCs, hooks from a prompt).

Neither would exist on a 2-person team without the dark factory. The reframe: **the bottleneck on small teams isn't talent, it's coverage** — somebody has to be in the loop for every PR. Agents are good at coverage; humans are good at taste. Let each do what they're good at.

### 3. Voice as code — turning a brand voice into a system prompt

Every piece of content we ship needs to sound like protoLabs.studio. Old answer: write a long style guide, hope people read it. New answer: voice principles, lexicon, surface-specific templates all live in JSON schemas. A Python server composes them into a system prompt per surface — Twitter post, release notes, blog opening. Agent calls one endpoint, gets the voice rules, drafts on-brand.

Three commits to take it from idea to working: schemas, specs, FastAPI server. 17 voice principles, 51 lexicon entries, 11 surfaces, all queryable over HTTP. Side benefit: brand drift becomes a `git diff` of a JSON file, not a vibe.

**Pattern to steal**: anything you'd write as a "style guide" can be a spec-driven system prompt the same way. The schema disciplines the prose; the API lets every consumer pull the live version.

---

## Positions (defendable, specific — these are debate hooks)

- **Single-agent loops have a ceiling around the writer-reviews-its-own-PR mark.** If you haven't split your agent processes, you're hitting it whether you've noticed or not. The failure mode is silent merges, not visible errors.

- **The right shape for AI-native products is the indie studio, not the SaaS startup.** A small team with taste and a portfolio of weird things beats a venture-funded "AI X" platform for the next few years. The platforms will win their corner of the market; the studios will define what the technology is *for*.

- **Open source the tools, sell the experiences.** Selling dev tools in 2026 means competing with the foundation labs. Selling things built with dev tools — games, simulators, content — means competing with people who don't have the dev tools.

- **Bank every on-brand draft as training data, from day one.** Whether or not you ever fine-tune, the cost of capture is near-zero and the cost of *re-creating* the training data later is the months you spent producing it. We capture every AI-drafted-then-human-edited piece as a preference pair.

- **"Voice as a vibe" doesn't scale past one person.** The moment a second person — or an agent — produces content, undocumented voice becomes drift. Schemas and tests aren't overkill for brand; they're the only way brand survives team growth.

---

## Patterns the audience can steal

- **Schemas → specs → core lib → server.** JSON Schema (the contract) → JSON instances (the data) → a small typed library (Pydantic models + loader) → an HTTP API the rest of the system reads. Works for voice, for decision records, for product taxonomies — anywhere "configuration" wants to be testable and version-controlled.

- **Antagonistic review for any agent self-review step.** Two processes, two system prompts, no shared state. ~30% more compute; ~4× fewer silent failures.

- **Capture-as-default.** Every drafting endpoint returns a `draft_id`. When the human edits and finalizes, post the final + draft_id back; server pairs them into a `previous_output` + `output` record with the voice config revision attached. Banking signal *while you work* is much cheaper than going back to extract it.

- **One MCP server per project domain.** Don't write code your agents need to invoke — expose it as MCP tools and let agents call them. We added a 200-line MCP server that gives every Claude Code agent in the studio access to voice and corpus capture; no boilerplate per agent.

---

## "What do you mean by…" — quick-reference defs (in case host pushes)

- **Dark factory** — industrial term for a lights-out, fully-automated factory. We use it for protoMaker: agents running unattended on a Kanban board, shipping features for human review. Production line, not a product.
- **Voice as code** — voice rules (principles, lexicon, templates) stored as schemas/specs/JSON and served over HTTP. Composes into a system prompt per surface.
- **Antagonistic review** — splitting writer + reviewer into separate agent processes with the same model but different system prompts; reviewer is instructed to *find problems*, not validate.
- **Corpus capture / DFT** — banking on-brand (AI-draft + human-final) pairs as preference data. Eventual target is *distribution fine-tuning* — training the output distribution to match human, not per-sample matching, which kills SFT tells like the em-dash and "it's not X, it's Y."
- **Surface** — a content type with its own rules: Twitter post, release notes, YouTube intro. Each has a JSON spec; the AI knows which to use.

---

## Things you could demo / link

- **`/v1/voice/context?surface=release-notes`** — live curl, show the composed system prompt come back as plain text. Best 30-second demo of the whole voice-as-code idea.
- **PilotProtocol replay viewer** — if you can drop a 10-second clip, do.
- **The MCP server in Claude Code** — open the studio-brand repo, show the tools registering. "This is how every agent in our studio gets the voice."
- **The board with auto-mode running** — if you've got a short clip of agents picking features off the backlog overnight, that's a productivity-money-shot.

Post-show, drop in show notes:
- `github.com/protoLabsAI/studio-brand` — the voice + content system
- `github.com/protoLabsAI/protoMaker` — the dark factory (engine)
- `rosmine.ai/2026/05/18/fixing-llm-writing-with-distribution-fine-tuning/` — the DFT thesis we're banking corpus for

---

## Questions to bounce back to the host (keeps it conversational)

- "What are *you* seeing across the indie/small-team builders right now — is multi-agent making it through, or is it still single-agent + better prompts?"
- "Where do *you* think the line is between agents that ship work and agents that just simulate productivity? We've got our take, but I'd love yours."
- "If you had to pick one practice that separates teams getting real lift from AI vs the ones just running in place — what is it?"

---

## Off-limits / be careful

- **Don't say `Automaker`** in external context. It's the internal codename; public name is **`protoMaker`**.
- **Don't reference `proto-labs.ai`** — internal infra domain, not public.
- **Don't lead with agent personas** (Quinn, AVA, etc.). They're internal protoMaker concerns, deliberately out of scope for the brand. If asked, "the engine has internal agent personas but we don't lead with them."
- **Banned phrases under any pressure**: "AI-powered," "supercharge," "10x," "revolutionary," "cutting-edge," "next-gen," "the future of," "we're excited to announce." If you catch yourself reaching for one, the sentence underneath needs a number.
- **Don't found-er-cosplay**: no "three years deep in agentic AI," no "I built a fleet of agents in a weekend." De-center the founder is locked (north-star P6). The work is the lead, not the bio.
- **No "anyone can do this with AI now"** type lines — that's the techbro trap, even when accidentally true. The interesting claim is *how* we did it, not that AI lets anyone do anything.
- **Gnostic Humor** is Josh's partner — name them if relevant, but don't speak for them. If they're on the show too, defer to them on their own work.

---

## Tagline (for closer / signoff)

> **We build systems that build themselves.**

Sentence-leading capitalization, period at the end. Don't deform it.

---

## If the host asks "what's next?"

> Next four things we're trying to ship:
> 1. PilotProtocol replay viewer to public release — make it a thing people can fork.
> 2. MythXEngine generating worlds end-to-end from a prompt.
> 3. Open-sourcing the studio-brand voice system as a plugin pattern other studios can adopt.
> 4. A first attempt at distribution fine-tuning on our banked corpus.

Don't promise dates. The honest "couple weeks, couple months" is fine; "by next quarter" is a trap.
