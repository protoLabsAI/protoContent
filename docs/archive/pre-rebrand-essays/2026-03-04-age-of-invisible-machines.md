# Everything Everywhere All at Once: The Age of Invisible Machines

> **Pre-rebrand reference.** Not current protoLabs.studio voice. See [`README.md`](README.md) and [`../voice-lineage.md`](../voice-lineage.md).

- **Author:** Josh Mabry
- **Published:** 2026-03-04 · *Thoughts by Josh Mabry* (Substack)
- **Source:** https://thoughtsbyjoshmabry.substack.com/p/everything-everywhere-all-at-once
- **Subtitle:** *The organizations that win aren't building what you think they're building.*

---

## A Parable

Two organizations. Same industry. Same market pressure. Same mandate from the board: "We need AI."

Org A watches what Org B is doing. The influencers say Org B is building a sidewalk — a nice, visible path forward. So Org A builds a sidewalk too. Fast. They slap concrete down as quickly as possible. Investors love it. The board is thrilled. "Look how fast we're moving. We're crushing Org B."

But Org B isn't building a sidewalk.

They're building a conveyor belt.

It looks slower from the outside. There's no ribbon to cut, no demo to show off at the next all-hands. They're calibrating motors, testing load capacity, making sure every person in the organization understands what happens when the switch flips. It's unglamorous work. Nobody writes a LinkedIn post about linting standards.

Org A is miles ahead — or so they think. They're already spending the money they haven't made yet, high-fiving over quarterly reports, dreaming of unicorn valuations.

Then they hear a sound from across the street. A celebration.

Org B slots in the final piece, flips a switch, and everything starts moving. Not one thing. Everything. Simultaneously. Continuously. Without anyone pushing it.

Org A stares at their sidewalk. People are still walking on it. Manually. One step at a time.

Now they have a choice: rip up the sidewalk and start building a conveyor belt from scratch, or try to chisel out the sloppy concrete and retrofit something that was never designed to move on its own.

Neither option is good. Both are expensive. And Org B's belt is already running.

## The Wrong Conversation

The entire industry is having the wrong conversation about AI.

"We need agents." "We need copilots." "We need a chatbot for our customers." These are feature requests dressed up as strategy. They're the sidewalk.

The actual challenge was never the AI. Agents aren't hard. You can spin one up in an afternoon. The hard part — the part that leadership doesn't want to fund because it doesn't photograph well — is everything underneath.

It's the automation architecture that lets systems talk to each other without a human in the middle. It's the data modeling that ensures every agent, every pipeline, every service is working from the same source of truth instead of hallucinating its own. It's the organizational readiness — the part where you actually prepare your people for a world where their job shifts from doing the work to guiding the systems that do it. It's the design standards and code quality practices that determine whether an AI agent produces something shippable or something that has to be rewritten by hand. And it's the cultural shift — the hardest one — from measuring output by hours worked to measuring it by systems orchestrated.

That's the conveyor belt. And it's invisible.

## The Blueprint Was Already Written

In September 2022, Robb Wilson published The Age of Invisible Machines — a blueprint for hyperautomated ecosystems of intelligent digital workers. Two months later, ChatGPT dropped and the world lost its mind.

I'd already read the book. It laid out exactly what was coming: interconnected automations, conversational AI as infrastructure, organizations becoming self-driving. Not one flashy chatbot — an entire ecosystem of invisible systems working in concert. Wilson called them "invisible machines" because the point was never for humans to see them work. The point was for humans to stop working.

That framing changed how I thought about everything. While everyone else was scrambling to figure out what a large language model even was, I was already shaping the skillsets for that future. Building RAG pipelines, orchestrating multi-agent systems, designing the kind of infrastructure that Wilson described — the boring, critical, invisible stuff that actually makes organizations move.

Three years later, I have an autonomous AI development studio with a team of specialized agents that ship production code while I sleep. 3,750 commits. 1,300+ pull requests. 430,000 lines of TypeScript. One human.

That didn't happen because I chased the hype. It happened because I followed the technology.

## The New Job

Here's the part that sounds like science fiction but is already real: your job is no longer to do the work. Your job is to guide the systems that do the work, verify the output, correct where it's wrong, and feed those corrections back in so the system improves itself.

That's it. That's the entire shift.

Here's what that looks like in practice. An AI agent on my team picks up a feature, writes the code, opens a pull request. CI runs. The linter catches something. The agent reads the failure, fixes it, pushes again. If the PR gets review feedback, the agent addresses it. If it fails twice, the system escalates to a more capable model and tries a different approach. My role is to set the standards, review the output, and correct the system where it drifts. Every correction makes the next run better. The system learns.

But none of that works without the invisible infrastructure. Linting standards. Design rules. Consistent data models. Pipeline architecture. Organizational discipline. The kind of investment that doesn't show up in a demo but determines whether your conveyor belt runs or jams.

## The Race to the Bottom

I've been talking about this for years. Stop what you're doing. Pay attention. Learn how these systems work. Not the surface-level prompt engineering — the actual architecture underneath.

But people are too distracted by the shiny things. Every week there's a new model, a new wrapper, a new startup claiming they've solved AGI with a React app and a system prompt. The influencers chase it. The investors fund it. The sidewalks multiply.

There is a stable path forward. It requires work, foresight, patience, and collective collaboration. It means investing in the invisible infrastructure that nobody wants to fund because you can't put it in a pitch deck.

So here's what you do Monday morning: audit your automation layer. Can an AI agent plug into your system tomorrow and start shipping work? If the answer is no — if there's no consistent data model, no CI pipeline, no design standards, no clear interface between human review and machine execution — then you don't have infrastructure. You have a sidewalk.

The organizations that figure this out will flip their switch and watch everything move. The ones that don't will be standing on their sidewalk, wondering why they're still walking.

The age of invisible machines is already here. The question is whether you're building one, or just pouring concrete.
