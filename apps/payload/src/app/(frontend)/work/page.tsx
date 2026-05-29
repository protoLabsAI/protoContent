import Link from "next/link";

export const metadata = {
  title: "Work",
  description:
    "The tools we build for our own use, and the experiments we build with them. Patterns to study and steal.",
};

type Status = "Released" | "Active" | "In progress" | "Pre-alpha" | "Concept" | "Private";

type Item = {
  name: string;
  desc: string;
  href?: string;
  status?: Status;
};

// Tools — patterns people can follow, bespoke to us. The dark-factory
// machinery + the infra patterns that fall out. All public + forkable.
// Ordered as the spine runs: orchestrate → execute → runtime → fleet, then
// the supporting tools.
const TOOLS: Item[] = [
  { name: "protoWorkstacean", desc: "Event orchestrator and fleet switchboard. Intakes lifecycle + external events and routes work across the portfolio.", href: "https://github.com/protoLabsAI/protoWorkstacean", status: "Active" },
  { name: "protoMaker", desc: "The dark factory. Board → features → worktrees → PRs. Named agents, worktree isolation, antagonistic review, 159 MCP tools.", href: "https://github.com/protoLabsAI/protoMaker", status: "Active" },
  { name: "protoCLI", desc: "An AI agent that lives in your terminal; ships @protolabsai/sdk.", href: "https://github.com/protoLabsAI/protoCLI", status: "Active" },
  { name: "protoAgent", desc: "Distributed A2A fleet-agent substrate on LangGraph.", href: "https://github.com/protoLabsAI/protoAgent", status: "Active" },
  { name: "protoPatch", desc: "Review code. Patch bugs. Land PRs.", href: "https://github.com/protoLabsAI/protoPatch", status: "Active" },
  { name: "protoBanana", desc: "Chat-native image generation + editing, open-source.", href: "https://github.com/protoLabsAI/protoBanana", status: "Active" },
  { name: "release-tools", desc: "Reusable release-notes generator + Discord embed action. Used across every protoLabs repo.", href: "https://github.com/protoLabsAI/release-tools", status: "Released" },
];

// Experiments — patterns people can follow, not products. What we build
// with the tools. Public ones link; in-development ones are named.
const EXPERIMENTS: Item[] = [
  { name: "protoVoice", desc: "Full-duplex voice agent on Pipecat. Whisper + Kokoro + vLLM, adaptive barge-in.", href: "https://github.com/protoLabsAI/protoVoice", status: "Active" },
  { name: "rabbit-hole", desc: "Multi-source research agent. Takes a topic and a budget; builds a knowledge graph.", href: "https://github.com/protoLabsAI/rabbit-hole.io", status: "Released" },
  { name: "mythxengine-sdk", desc: "Deterministic multi-agent worlds in Rust. Genre-agnostic; games are packs.", status: "In progress" },
  { name: "PilotProtocol", desc: "Mech-vs-mech agent battling on a hex grid. Click-through replay shows each model's reasoning.", status: "Pre-alpha" },
  { name: "protoLab", desc: "LLM eval, training, inference. CUDA-graph + quantization findings on Blackwell.", status: "Active" },
];

function RepoList({ items }: { items: Item[] }) {
  return (
    <div>
      {items.map((it) =>
        it.href ? (
          <a key={it.name} href={it.href} className="row row-wide" target="_blank" rel="noreferrer noopener">
            <span className="row-label">{it.name}</span>
            <span className="row-desc">{it.desc}</span>
            {it.status && <span className="row-status">{it.status.toLowerCase()}</span>}
          </a>
        ) : (
          <div key={it.name} className="row row-wide">
            <span className="row-label">{it.name}</span>
            <span className="row-desc">{it.desc}</span>
            {it.status && <span className="row-status">{it.status.toLowerCase()}</span>}
          </div>
        ),
      )}
    </div>
  );
}

export default function WorkPage() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="eyebrow">Work</div>
          <h1>The tools, and what we build with them.</h1>
          <p className="hero-lead">
            Tools are built for our own use first — forkable, bespoke to us. Experiments are
            what we build with them: patterns to study, not products to buy.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Tools</div>
          <p className="section-intro">
            The spine, top to bottom: orchestrate → execute → runtime → fleet, plus the tools
            that fall out of running it. Built for our own use; fork what&apos;s useful.
          </p>
          <RepoList items={TOOLS} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Experiments</div>
          <p className="section-intro">
            What the tools produce. Patterns to learn from — repos open as they mature.
          </p>
          <RepoList items={EXPERIMENTS} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Install in your codebase</div>
          <p className="section-intro">
            That&apos;s what consulting is for — pattern transfer, not retainer work.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/consulting" className="btn btn-primary">Consulting</Link>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="btn">
              All repos
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
