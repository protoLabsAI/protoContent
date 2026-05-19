# Source signals — Discord thread, 2026-05-18 / 2026-05-19

Raw extraction from the Chukz × Gnostic Humor brand thread. Organized by theme so the foundation doc can cite back here. Direct quotes preserved in `> blockquote`. Anything in `[brackets]` is editorial inference.

## The studio model

> "we just need a few scraps" — Chukz
>
> "we're building things that are fun and novel usages of LLMs/agents. Dev tool repos that get published are 'byproducts' of us wanting to build fun stuff -- rather than the focus" — Gnostic Humor

- Small team (Chukz + Gnostic Humor as the two named voices in this thread).
- Many parallel experiments. Not one big product.
- The studio's *output* is experiments + open source byproducts + educational content.
- Anti-platform-play. Pro-portfolio-of-weird-things.

## Strategy: build → deploy → engage → repeat

> "I think we're alluding to a strategy of releasing without monetization while we build an audience and community. Releasing mythxengine as a world generator, pilotProtocol as an early POC for agent battling, etc. We could also publish some of your protoLabs repos. Start getting interactions on reddits, github forks, etc. Which makes sense I think! Let's build, deploy, engage, repeat." — Gnostic Humor
>
> "we'll stumble upon the thing worth monetizing in this process. By then we'll have community and platform to sell the idea." — Chukz
>
> "Just need to front load a shit ton of content this week and drip feed it over the next few weeks intermittently with the work that is happening in real-time" — Chukz

**Implications:**
- Release cadence > release polish.
- Content is the funnel, not ads.
- Monetization comes later, *through* community, not in spite of it.
- Drip content + real-time work-in-public.

## Differentiator

> "if we just focus on having good educational content as the driver vs being amazing animators or 3d modelers, that should help seperate us" — Chukz
>
> "along with open source code and sdks to work with our systems, feels like those are all pretty unique when combined" — Chukz

The combination — **fun experiments + educational breakdowns + open-source SDKs** — is the wedge. Not any single piece.

## Anti-patterns (the explicit "not this")

> "jesus christ... so fucking stupid… I will not sink that far in the pursuit of selling shit.. god.. I want out of this industry so bad" — Chukz, on a Peter Steinberger marketing screenshot
>
> "peter steinberger is a douche techbro to start with, but yeah.. its all a race to the bottom with these fucks" — Chukz
>
> "Why does it all have to end up so douchey?" — Gnostic Humor
>
> "means there is a market for those of us non-douche people who like technology!" — Gnostic Humor

**Brand commitments derived:**
- Never marketing-arms-race tactics (FOMO countdowns, fake urgency, founder-hype thirst posts).
- No "techbro" register. Genuine over manufactured.
- "Non-douche people who like technology" is a stated audience self-identification — *both for who we are AND who we serve.*

## Production aesthetic & guidelines

> "We def dont need as high production quality to start" — Chukz
>
> "going back to the 2d hex is the play. We can save voxels for making a physics based game." — Chukz
>
> "I think 2d pixel art will be the play for us. As much as I always want to go back to 3d, it just adds a chonky layer to the stack" — Chukz
>
> "we'll lock in the brand, ecosystems, and guidelines like no in house 3d animation, etc" — Chukz

**Hard guidelines (this thread):**
- **No in-house 3D animation.**
- **2D pixel art** is the default visual register for games/experiments.
- Voxels reserved for one specific case (physics game).
- Stack lightness > production fidelity.

## Content tactics

> "all of these kinds of videos end up getting so many views. We def dont need as high production quality to start" — Chukz, sharing Icoso's *"I Made an Evolution Simulator"*
>
> "I feel like we can do breakdowns like this of our experiments for youtube" — Chukz
>
> "They have so many fkn views. People love this sht" — Chukz, on RL experiment YouTubers

**Channels & formats:**
- **YouTube** — experiment breakdowns, Icoso-style. Educational, not promotional.
- **Reddit** — interactions in relevant subs.
- **GitHub** — forks, stars, open source artifacts as content.
- **Discord** — community (already provisioned).
- **Twitter/X / LinkedIn** — implied but not explicit in this thread.

**References to study:**
- Icoso — *I Made an Evolution Simulator* (`youtube.com/watch?v=f7vH2Li9KOw`)
- Nate B Jones — *The 5 Levels of AI Coding* (`youtube.com/watch?v=bDcgHzCBgmQ`)

## Tagline

> Confirmed by Josh: **"we build systems that build themselves"** (or near-variant)

Lands the autonomous + self-improving angle. Recursive structure mirrors the work itself. Doesn't say "AI."

## Products in flight (this thread)

See `products.md` for the running inventory. New names surfaced here:

- **PilotProtocol** — mech-vs-mech agent battling, hex grid, reasoning panels. Pre-alpha. Click-through replay viewer is the new direction.
- **MythXEngine** — world/story generator. Pivot: AI-driven TTRPG ships first, players added later as agents refine gameplay.
- **AGI-4X** — repo mentioned in PRs.
- **release-tools** — reusable release-notes generator + GitHub Action.
- **protoLedger** — mentioned (write access granted).
- **survival game** — work in progress, mockup shared.
- **Clawpatch** — *external* (openclaw folks), under evaluation as code-review tool, not a protoLabs product.

## Infrastructure / domains

- `protolabs.studio` — primary brand domain (Josh's email).
- `proto-labs.ai` — infrastructure (`api.proto-labs.ai`, `ai.proto-labs.ai`).
- `protoLabsAI` — GitHub org.
- Models served via `api.proto-labs.ai/v1/models` (OpenAI-compatible endpoint, inferred from URL shape).

[`needs input`] How does the proto-labs.ai vs protolabs.studio split work? Infrastructure vs brand?

## Tooling preferences signaled

- **beads_rust** (Steve Yegge's beads, Rust port) — local-first task tracker, SQLite + JSONL, git-trackable. Chukz wants this as the in-repo decomp layer beneath Linear.
- **Clawpatch** — under evaluation, possibly adjacent to or replacing CodeRabbit.
- **Linear** — high-level planning surface (kept).
- **GitHub Actions** — release automation, self-hosted runners.

## Operator voice (Chukz, casual register)

Direct chat samples — useful for calibrating "operator-on-Discord" tone vs. "brand voice on the site":

- "this is so fkn cool, man.."
- "fk yes"
- "Whelp I caught up on sleep against my will lol"
- "I'm just thinking about the guys on youtube who make the different reinforcment learning experiments. They have so many fkn views."
- "I just need a few days to make anything we want :nicebus:"

Casual register has: lowercase starts, "fk" softenings, dry humor, partner-energy, no marketing voice. The *brand* register is this voice cleaned up — not sterilized.

## Open editorial questions surfaced

- Tagline phrasing — "we build systems that build themselves" or refine?
- protolabs.studio vs proto-labs.ai naming — same brand, two domains, or two brands?
- Is Gnostic Humor a co-founder / partner role? Should they be named on the brand? (`needs input`)
- Does the brand foreground the games (PilotProtocol, MythXEngine) or the dev infra (protoMaker)?
- Tournament / benchmark series — branded property? Recurring content?
