/**
 * Batch idea-mining seed — the initial content-pipeline runway.
 *
 * Captures a backlog of grounded content Ideas into the `ideas` collection.
 * Same shape as add-workflow-split-idea.ts, parameterized over an array.
 * Idempotent: skips any Idea whose title already exists (so it composes
 * cleanly with the one-shot scripts + drive-by mine-idea.ts calls).
 *
 * Run when the stack is up:
 *   cd apps/payload && pnpm tsx src/scripts/seed-ideas.ts
 *
 * Grounding discipline (per docs/how-to/mine-content-ideas.md):
 *   - Every Idea names a real, verifiable source (a repo, a doc, a quote).
 *   - No fabricated numbers. Where a metric would sharpen the post but isn't
 *     confirmed, the note carries a "[verify: ...]" marker — Cindi/Josh
 *     confirms before it ships. V1 (specific over abstract) is satisfied by
 *     a name or a tradeoff even when a number is still pending.
 *   - Capture does NOT bypass the voice gate. These sit at idea_status='raw';
 *     drafting still waits on voice locking.
 */

import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../../.env.local") });
dotenv.config({ path: path.join(here, "../../.env") });

type SeedIdea = {
  title: string;
  source: string;
  summary: string;
  notes: string;
  surfaces: string[]; // surface_ids
  tags: string[];
  pillar: "P1-breakdown" | "P2-show-the-work" | "P3-os-pattern" | "P4-tournament" | "P5-antifragile";
};

/**
 * The runway. Ordered roughly by readiness-to-draft, not by pillar.
 * Pillars map to docs/explanation/content-strategy.md §3.
 */
const IDEAS: SeedIdea[] = [
  // ─────────────── P3 — Open-source patterns (released, lowest-risk to ship first) ───────────────
  {
    title: "Every studio repo cuts releases the same way — and it's one GitHub Action",
    source: "repo:protoLabsAI/release-tools (status: released); used across every protoLabs repo",
    summary:
      "release-tools is a reusable Action: push a v* tag, an LLM summarizes the changelog, it posts to Discord and creates the GitHub Release. One pattern, every repo.",
    notes:
      "Released and load-bearing — protoContent itself uses it (see .github/workflows/release.yml, docs/how-to/cut-a-release.md). The post is the pattern, not the product (P7): here's how we made release notes a solved problem across a multi-repo studio, steal it. Anchor on the mechanic: tag bypasses branch protection → gateway-summarized changelog → Discord embed + canonical GitHub Release. [verify: count of repos using it] for a number.",
    surfaces: ["blog-opening", "twitter-thread", "release-notes", "readme-hero"],
    tags: ["release-tools", "workflow-patterns", "pattern-explainer", "iac"],
    pillar: "P3-os-pattern",
  },
  {
    title: "We scaffold new projects with our whole methodology in one npx command",
    source: "repo:protoLabsAI/create-protolab (status: released)",
    summary:
      "create-protolab is the npx scaffolder that drops a new project in with the studio's methodology baked in — context files, git flow, the .automaker baseline.",
    notes:
      "Released. The breakdown: what conventions a new repo inherits on day zero and why each one earns its place (worktree isolation, context files, the PR-only main, beads). Pairs with the protoMaker context-files idea below. [verify: exact list of what the scaffold drops in] against the current template.",
    surfaces: ["blog-opening", "twitter-single", "readme-hero"],
    tags: ["create-protolab", "workflow-patterns", "pattern-explainer"],
    pillar: "P3-os-pattern",
  },

  // ─────────────── P1 — Experiment breakdowns (the hero pillar) ───────────────
  {
    title: "A research agent that turns a topic and a budget into a knowledge graph",
    source: "repo:rabbit-hole.io (status: released); also a skill in this repo (rabbit-hole:research)",
    summary:
      "rabbit-hole.io is a multi-source research agent: give it a topic and a budget, it fans out, fetches, verifies, and builds a knowledge graph instead of a wall of text.",
    notes:
      "Released — hero-pillar candidate (P1). Format: YouTube breakdown + blog cross-post + repo. The interesting mechanic for a builder audience: the budget as a first-class control on fan-out depth, and the graph as the output shape (entities/edges) rather than prose. Reference shelf for the video: Icoso framing. [verify: the budget unit + what the graph bundle schema looks like] from the repo before drafting.",
    surfaces: ["youtube-intro", "blog-opening", "twitter-thread"],
    tags: ["rabbit-hole", "agent-orchestration", "breakdown"],
    pillar: "P1-breakdown",
  },
  {
    title: "A full-duplex voice agent you can interrupt mid-sentence",
    source: "repo:protoVoice (status: active, public); live at voice.proto-labs.ai",
    summary:
      "protoVoice is a full-duplex voice agent on Pipecat — Whisper for ears, Kokoro for voice, vLLM for the brain. Full-duplex means you can talk over it.",
    notes:
      "Public + live (voice.proto-labs.ai). The builder-interesting part is the full-duplex loop: barge-in handling, the Whisper→vLLM→Kokoro pipeline latency budget, and where it breaks (P2 honesty). Good YouTube demo: show the interruption working, then show the failure mode. [verify: end-to-end latency number] — only ship a figure if it's measured.",
    surfaces: ["youtube-intro", "blog-opening", "twitter-thread"],
    tags: ["protoVoice", "agent-orchestration", "model-serving", "breakdown"],
    pillar: "P1-breakdown",
  },
  {
    title: "Your voice agent should be a pipeline, not a prompt loop",
    source: "repo:ORBIS (status: public, open-source); app.py + agent/ + voice/ directories",
    summary:
      "ORBIS isn't a chat loop. The agent is a streaming Pipecat pipeline where the LLM is one node among ~16, and the tool surface is tiny because it's primarily a router that delegates to a fleet.",
    notes:
      "Angle 1 from the raw material: 'Your voice agent should be a pipeline, not a prompt loop.' The architecture + the latency-hiding processors. Broadly useful for anyone building voice agents. ORBIS is open source now, so the post can link straight to the code.\n\nThe chain (~16 nodes): mic → EchoGuardSuppressor → SpeakerGate → STT → AudioTagsTap → CancelGate → AskGate → UserAggregator → BargeInGate → MicroAckInjector → backchannel → delivery → LLM → StallWatchdog → TTS → output → ProsodyTagStripper → AssistantAggregator.\n\nKey nodes to highlight:\n- BargeInGate (agent/bargein.py) — ~half of VAD interrupts are false (a cough); holds a ~350ms grace window before cutting the bot off\n- MicroAckInjector (agent/micro_ack.py) — if no token in 2.5s, slips in 'mm, one sec' so there's no dead air\n- EchoGuardSuppressor (agent/echo_guard.py) — drops mic frames while the bot speaks + 800ms after (half-duplex)\n- Two-model LLM split (voice/llm/two_model.py) — router model for first call, cheaper content model after tool returns\n- System prompt composed per session (_effective_prompt, app.py:687) — base persona + TOOL rules + auto-generated CAPABILITIES block from registered tools + fleet roster\n- Narrow tools, heavy delegation (agent/tools.py) — 5 local sync tools + 2 async hand-offs (delegate_to, orchestrate)\n\nFollow-ups before publishing:\n- Turn key file refs into real, trimmed code snippets\n- Add a diagram of the pipeline chain\n- Link to the ORBIS repo (app.py, agent/, voice/)\n- [verify: exact node count in the pipeline] against current code",
    surfaces: ["blog-opening", "twitter-thread"],
    tags: ["ORBIS", "voice-agent", "pipecat", "streaming-pipeline", "agent-orchestration", "breakdown"],
    pillar: "P1-breakdown",
  },
  {
    title: "Mech-vs-mech: two agents fight on a hex grid and you can replay every decision",
    source: "repo:PilotProtocol3d (status: pre-alpha)",
    summary:
      "PilotProtocol3d pits agent against agent on a hex grid, with reasoning panels and a click-through replay viewer — you scrub the match and see why each move happened.",
    notes:
      "Pre-alpha — this is also the seed of the P4 tournaments pillar (still parked per content-strategy §3 P4; don't pre-commit to a branded property). For now: episodic breakdown content. The replay viewer + reasoning panels are the hook — agent legibility as entertainment. 2D/pixel-art constraint applies (content-strategy §6: no in-house 3D animation). Builds on mythxengine determinism (next idea) for replayability.",
    surfaces: ["youtube-intro", "twitter-thread", "blog-opening"],
    tags: ["mythxengine", "worldsim", "breakdown", "agent-orchestration"],
    pillar: "P4-tournament",
  },

  // ─────────────── P2 — Show the work (builders to builders) ───────────────
  {
    title: "Parallel agents don't step on each other because each gets its own git worktree",
    source: "repo:protoMaker (status: active); lexicon term 'worktree isolation'",
    summary:
      "protoMaker runs every feature in its own git worktree, so a fleet of agents works in parallel without merge collisions. Isolation is the unlock for fleet-scale autonomy.",
    notes:
      "Core dark-factory pattern (P2). The argument: single-workspace agent setups serialize or corrupt each other; worktree-per-feature is the cheap fix that makes a fleet viable. Sibling to Idea id=1 ('Split the prototype, don't refactor it') at the agent level. [verify: agent/fleet size protoMaker actually runs] before quoting a number.",
    surfaces: ["blog-opening", "twitter-thread", "twitter-single"],
    tags: ["protoMaker", "agent-orchestration", "workflow-patterns", "pattern-explainer"],
    pillar: "P2-show-the-work",
  },
  {
    title: "Every agent loads the studio's rules before it writes a line",
    source: "repo:protoMaker (status: active); lexicon term 'context files' (.automaker/context/)",
    summary:
      "protoMaker injects studio conventions into every agent session via context files in .automaker/context/ — the agent reads them before writing any code. Rules as data, not hope.",
    notes:
      "P2 pattern. The point for a builder audience: you don't get consistent agent output by prompting harder, you get it by making the rules a file every session loads. This repo's CLAUDE.md is the same idea. Connects to voice-as-code (next idea) — same move applied to brand voice.",
    surfaces: ["blog-opening", "twitter-single", "reddit-submission"],
    tags: ["protoMaker", "workflow-patterns", "agent-orchestration", "pattern-explainer"],
    pillar: "P2-show-the-work",
  },
  {
    title: "We made our brand voice a system prompt you can query over MCP",
    source: "repo:protoContent (this repo); specs/voice/ → Payload collections → /api/voice/context → MCP",
    summary:
      "Brand voice as code: JSON-Schema'd principles, lexicon, and per-surface templates compose into a system prompt any agent fetches over MCP before drafting. Voice stops being a PDF nobody reads.",
    notes:
      "P2 + meta (the content machine documenting itself — on-brand: show the work). The pipeline: schemas/voice → specs/voice → Payload collections → renderSystemPrompt → /api/voice/context → MCP voice_context(). 17 principles, 65 lexicon entries, 11 surfaces (verifiable in specs/). The argument: a 'voice guide' humans skim is dead on arrival; a voice an agent must call before writing is enforced. Careful with P6 (de-center founder) — frame as the system, not the author.",
    surfaces: ["blog-opening", "twitter-thread", "linkedin"],
    tags: ["studio-brand", "voice-as-code", "pattern-explainer", "agent-orchestration"],
    pillar: "P2-show-the-work",
  },
  {
    title: "Deterministic agent worlds: same inputs, bit-identical replay",
    source: "repo:mythxengine-sdk (status: in progress); lexicon term 'determinism'",
    summary:
      "MythXEngine guarantees that for a fixed (engine_version, pack_versions, scenario_version, seed, locked_plan_batches), the resolver produces bit-identical state across runs. Determinism is what makes a multi-agent world replayable.",
    notes:
      "P2 pattern-explainer, deeper end. Why a builder cares: non-deterministic agent sims can't be debugged or replayed; pinning every input to a version + seed gives you reproducibility, which is what makes the PilotProtocol replay viewer possible at all. Genre-agnostic Rust substrate; games are packs (lexicon: substrate/pack). Internal-only term 'substrate' — keep it but gloss it once. In progress, not released — frame as 'how we're building it,' honest about what's not done (P2).",
    surfaces: ["blog-opening", "twitter-thread"],
    tags: ["mythxengine", "worldsim", "pattern-explainer", "determinism"],
    pillar: "P2-show-the-work",
  },
  {
    title: "Risk-gated tool access for agents: PASSIVE, ACTIVE, REDTEAM",
    source: "repo:pwnDeck (status: active, private); lexicon term 'engagement mode'",
    summary:
      "pwnDeck gates an agent's tool access by engagement mode — PASSIVE reads, ACTIVE touches, REDTEAM exploits. The mode is the safety boundary, set before the agent runs, not mid-flight.",
    notes:
      "P2 pattern, generalizable well beyond pen-testing: any agent that touches external systems wants risk-tiered capability gating. pwnDeck is autonomous security research on a Steam Deck (LangGraph + hardware-in-the-loop), renamed from protoPen 2026-05-21. Repo is private — content describes the pattern, not the repo internals. Authorized-security-testing framing throughout; this is defensive/research, state it. The transferable lesson: capability boundaries as a declared mode beat per-call permission prompts.",
    surfaces: ["blog-opening", "twitter-thread", "reddit-submission"],
    tags: ["pwnDeck", "agent-orchestration", "pattern-explainer", "failure-mode"],
    pillar: "P2-show-the-work",
  },
  {
    title: "Six substrates, one operator: the studio is a stack that composes with itself",
    source: "doc:docs/explanation/portfolio.md (portfolio / six-substrate map)",
    summary:
      "protoLabs.studio isn't a product line — it's a stack of substrates (homelab-iac, protoLab, protoMaker, mythxengine, protoContent…) where each layer composes with the ones above it. One operator runs the whole thing.",
    notes:
      "P2, the highest-altitude piece — the through-line that makes the rest legible. Risk: drifts toward founder-narrative (P6) and abstraction (V1/V8). Mitigate by grounding every substrate in a concrete artifact and a concrete dependency on the layer below. Read docs/explanation/story.md + portfolio.md before drafting. Probably a blog/LinkedIn long-form, not a thread. Hold until a few concrete breakdowns have shipped so this lands as synthesis, not manifesto.",
    surfaces: ["blog-opening", "linkedin"],
    tags: ["studio-brand", "decision-records", "breakdown"],
    pillar: "P2-show-the-work",
  },
  {
    title: "Your agent isn't sandboxed — what NVIDIA OpenShell taught us about isolating AI agents",
    source:
      "repo:protoLabsAI/protoAgent ADR 0008 (sandboxing-and-openshell) + ADR 0007 (directory-aware-operator-agent); PRs #410 (egress allowlist + OpenShell policy gen), #411 (Compose + K8s deploy), #409 (fenced fs toolset); external:NVIDIA OpenShell (docs.nvidia.com/openshell, github.com/NVIDIA/OpenShell)",
    summary:
      "Most 'agent sandboxes' are a vibe — a subprocess with a scrubbed env and an in-process path check. The fix isn't 'trust the model more' — it's isolation at the kernel: Landlock filesystem locking, seccomp syscall filtering, and deny-by-default network egress.",
    notes:
      "P2 pattern-explainer with a real confession in our own source. Open with protoAgent's execute_code docstring admitting 'isolation, not a true sandbox' — the three soft spots (subprocess runs as server user, advisory path fence, zero network egress control). Map NVIDIA OpenShell's four domains (Landlock, seccomp-BPF, netns+OPA egress proxy, inference routing) to what real isolation looks like. The two-layer fix we shipped: (1) deny-by-default egress allowlist on fetch_url (the real SSRF/exfil vector), (2) generate least-privilege OpenShell policy from protoAgent's own config (registry → Landlock paths, allowlist → egress). Two ideas to steal: one source of truth feeds both in-process and kernel layers; label your enforcement level honestly. Roxy (portfolio-manager fork) as the read-only tenant example — kernel-enforced, not persona-deep. GitHub channel. [verify: OpenShell schema pre-1.0 stability] before claiming any specific field names.",
    surfaces: ["blog-opening", "twitter-thread", "linkedin"],
    tags: ["protoAgent", "agent-sandboxing", "OpenShell", "security", "pattern-explainer"],
    pillar: "P2-show-the-work",
  },
];

function richText(text: string) {
  // Split on blank lines into separate paragraphs; preserves the multi-graf
  // structure mine-idea.ts collapses into one. Lexical root shape.
  const paragraphs = text.split(/\n\n+/);
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      direction: "ltr",
      version: 1,
      children: paragraphs.map((p) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        version: 1,
        children: [
          {
            type: "text",
            format: 0,
            style: "",
            mode: "normal",
            detail: 0,
            text: p,
            version: 1,
          },
        ],
      })),
    },
  };
}

async function main() {
  const { getPayload } = await import("payload");
  const { default: config } = await import("@payload-config");
  const payload = await getPayload({ config });

  let created = 0;
  let skipped = 0;

  for (const idea of IDEAS) {
    const existing = await payload.find({
      collection: "ideas",
      where: { title: { equals: idea.title } },
      limit: 1,
    });
    if (existing.docs.length > 0) {
      payload.logger.info(`[seed-ideas] skip (exists): ${idea.title}`);
      skipped++;
      continue;
    }

    const surfaceDocs = await payload.find({
      collection: "surface-templates",
      where: { surface_id: { in: idea.surfaces } },
      limit: 20,
    });
    const surfaceIds = surfaceDocs.docs.map((d) => d.id);

    await payload.create({
      collection: "ideas",
      data: {
        title: idea.title,
        idea_status: "raw",
        source: idea.source,
        summary: idea.summary,
        raw_notes: richText(idea.notes),
        candidate_surfaces: surfaceIds,
        tags: [{ tag: idea.pillar }, ...idea.tags.map((t) => ({ tag: t }))],
      } as never,
    });
    payload.logger.info(`[seed-ideas] created: ${idea.title}`);
    created++;
  }

  payload.logger.info(`[seed-ideas] done — ${created} created, ${skipped} skipped, ${IDEAS.length} total.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("[seed-ideas] FAILED:", err);
  process.exit(1);
});
