import Link from "next/link";

export const metadata = {
  title: "Work",
  description:
    "Six substrates the studio runs on, the experiments shipping on top, and the patterns we open-source as we go.",
};

type Status = "Released" | "Active" | "In progress" | "Pre-alpha" | "Concept";

type Item = {
  name: string;
  desc: string;
  href: string;
  status?: Status;
};

const SUBSTRATES: Item[] = [
  { name: "homelab-iac", desc: "Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Tailscale + Infisical. Hosts the proto-labs.ai TLD.", href: "https://github.com/protoLabsAI/homelab-iac", status: "Active" },
  { name: "protoLab", desc: "LLM eval + training + inference. LiteLLM gateway, Langfuse, vLLM. 2× RTX PRO 6000 Blackwell.", href: "https://github.com/protoLabsAI/protoLab", status: "Active" },
  { name: "protoMaker", desc: "Multi-agent dev orchestration. Named agents, worktree isolation, antagonistic review, 159 MCP tools.", href: "https://github.com/protoLabsAI/protoMaker", status: "Active" },
  { name: "mythxengine-sdk", desc: "Rust substrate for deterministic multi-agent worlds. Genre-agnostic; games are packs.", href: "https://github.com/protoLabsAI/mythxengine-sdk", status: "Active" },
  { name: "protoLedger", desc: "Decision-record + idea-to-MVP pipeline with hard-gated phases. JSON Schema draft-07 as the data contract.", href: "https://github.com/protoLabsAI/protoLedger", status: "Active" },
  { name: "studio-brand", desc: "Voice-as-code, corpus capture, content pipeline. The substrate this site runs on.", href: "https://github.com/protoLabsAI/studio-brand", status: "Active" },
];

const EXPERIMENTS: Item[] = [
  { name: "PilotProtocol", desc: "Mech-vs-mech agent battling on a hex grid. Click-through replay viewer shows each model's reasoning.", href: "https://github.com/protoLabsAI", status: "Pre-alpha" },
  { name: "MythXEngine", desc: "TTRPG world + story generator. Built on the mythxengine-sdk Rust substrate.", href: "https://github.com/protoLabsAI/mythxengine-sdk", status: "In progress" },
  { name: "protoPen", desc: "Autonomous security research + pen-testing. LangGraph + hardware-in-the-loop on a Steam Deck.", href: "https://github.com/protoLabsAI/protoPen", status: "Active" },
  { name: "protoVoice", desc: "Sub-200ms voice agent. Whisper + Kokoro + vLLM at voice.proto-labs.ai.", href: "https://github.com/protoLabsAI", status: "Active" },
  { name: "rabbit-hole", desc: "Multi-source research agent. Takes a topic + a budget; builds a knowledge graph.", href: "https://github.com/protoLabsAI", status: "Released" },
];

const PATTERNS: Item[] = [
  { name: "release-tools", desc: "Reusable release-notes generator + Discord embed action. Used across every protoLabs repo.", href: "https://github.com/protoLabsAI/release-tools", status: "Released" },
  { name: "create-protolab", desc: "npx-runnable scaffolder for new projects with the studio's methodology + conventions.", href: "https://github.com/protoLabsAI/create-protolab", status: "Released" },
  { name: "studio-brand", desc: "JSON Schema → JSON specs → composed system prompts. The voice-as-code pattern.", href: "https://github.com/protoLabsAI/studio-brand", status: "Active" },
];

function RepoList({ items }: { items: Item[] }) {
  return (
    <div>
      {items.map((it) => (
        <a key={it.name} href={it.href} className="row row-wide" target="_blank" rel="noreferrer noopener">
          <span className="row-label">{it.name}</span>
          <span className="row-desc">{it.desc}</span>
          {it.status && <span className="row-status">{it.status.toLowerCase()}</span>}
        </a>
      ))}
    </div>
  );
}

export default function WorkPage() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="eyebrow">Work</div>
          <h1>Six substrates. Experiments on top.</h1>
          <p className="hero-lead">
            Hardware through brand, all open source. The games and agents at the top are what
            walks out the front door.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Substrates</div>
          <RepoList items={SUBSTRATES} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Experiments</div>
          <RepoList items={EXPERIMENTS} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Patterns</div>
          <p className="section-intro">
            Open-source as we go. Fork, hack, ship.
          </p>
          <RepoList items={PATTERNS} />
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
