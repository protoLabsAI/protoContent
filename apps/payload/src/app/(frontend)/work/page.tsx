import Link from "next/link";

export const metadata = {
  title: "Work",
  description:
    "Six substrates the studio runs on, the experiments shipping on top, and the patterns we open-source as we go.",
};

type Status = "Released" | "Active" | "In progress" | "Pre-alpha" | "Concept";

type Item = {
  name: string;
  sub?: string;
  desc: string;
  href: string;
  status?: Status;
};

const SUBSTRATES: Item[] = [
  {
    name: "homelab-iac",
    sub: "Infrastructure",
    desc: "Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. Caddy + Tailscale + Infisical. Hosts the proto-labs.ai TLD and every service below.",
    href: "https://github.com/protoLabsAI/homelab-iac",
    status: "Active",
  },
  {
    name: "protoLab",
    sub: "Models",
    desc: "LLM eval + training + inference. 2× RTX PRO 6000 (192 GB VRAM), LiteLLM gateway, Langfuse for tracing, vLLM for local inference. The gateway every other service hits.",
    href: "https://github.com/protoLabsAI/protoLab",
    status: "Active",
  },
  {
    name: "protoMaker",
    sub: "Engineering",
    desc: "Multi-agent dev orchestration — the dark factory. Named-agent teams, worktree isolation, antagonistic review, 159 MCP tools as a Claude Code plugin. Internally codenamed Automaker.",
    href: "https://github.com/protoLabsAI/protoMaker",
    status: "Active",
  },
  {
    name: "mythxengine-sdk",
    sub: "Worlds",
    desc: "Rust substrate for deterministic multi-agent autonomous-agent research in MMO-shaped worlds. Genre-agnostic; games are packs. gRPC for federated agents.",
    href: "https://github.com/protoLabsAI/mythxengine-sdk",
    status: "Active",
  },
  {
    name: "protoLedger",
    sub: "Planning",
    desc: "Decision-record + idea-to-MVP pipeline with hard-gated phases. JSON Schema draft-07 as the data contract. studio-brand directly adapts this pattern.",
    href: "https://github.com/protoLabsAI/protoLedger",
    status: "Active",
  },
  {
    name: "studio-brand",
    sub: "Brand",
    desc: "Voice-as-code, corpus capture, content strategy. The substrate this site runs on. Brand voice is a Payload collection; content is a Payload collection.",
    href: "https://github.com/protoLabsAI/studio-brand",
    status: "Active",
  },
];

const EXPERIMENTS: Item[] = [
  {
    name: "PilotProtocol",
    sub: "Game / experiment",
    desc: "Mech-vs-mech agent battling on a hex grid. LLM agents reason in real time. Click-through replay viewer shows each model's thinking step.",
    href: "https://github.com/protoLabsAI",
    status: "Pre-alpha",
  },
  {
    name: "MythXEngine",
    sub: "Game / generator",
    desc: "TTRPG world + story generator. Built on the mythxengine-sdk substrate. Ships agent-driven first; player surfaces come later.",
    href: "https://github.com/protoLabsAI/mythxengine-sdk",
    status: "In progress",
  },
  {
    name: "protoPen",
    sub: "Specialized agent",
    desc: "Autonomous security research + pen-testing. LangGraph + hardware-in-the-loop (PortaPack H4M, Flipper Zero, WiFi Marauder, Steam Deck). Engagement modes — PASSIVE / ACTIVE / REDTEAM — gate tool access by risk.",
    href: "https://github.com/protoLabsAI/protoPen",
    status: "Active",
  },
  {
    name: "protoVoice",
    sub: "Specialized agent",
    desc: "Sub-200ms voice agent. Whisper (ASR) + Kokoro (TTS) + vLLM (reasoning). Lives at voice.proto-labs.ai. Drop-in voice in front of any agent.",
    href: "https://github.com/protoLabsAI",
    status: "Active",
  },
  {
    name: "rabbit-hole",
    sub: "Research platform",
    desc: "Multi-source research agent. Takes a topic and a budget; builds a knowledge graph; stops when the budget runs out or marginal information rate drops below threshold.",
    href: "https://github.com/protoLabsAI",
    status: "Released",
  },
];

const PATTERNS: Item[] = [
  {
    name: "release-tools",
    sub: "GitHub Action / library",
    desc: "Reusable release-notes generator + Discord embed action. Used across every protoLabs repo. Open source — drop into your workflow.",
    href: "https://github.com/protoLabsAI/release-tools",
    status: "Released",
  },
  {
    name: "create-protolab",
    sub: "npx CLI",
    desc: "npx-runnable scaffolder. Stands up a new project with the studio's methodology, conventions, and starter agent context files.",
    href: "https://github.com/protoLabsAI/create-protolab",
    status: "Released",
  },
  {
    name: "studio-brand",
    sub: "Voice-as-code pattern",
    desc: "JSON Schema → JSON specs → Payload collections → composed system prompts. The pattern this site runs on; the pattern we install as the voice-infra deliverable in consulting.",
    href: "https://github.com/protoLabsAI/studio-brand",
    status: "Active",
  },
];

function statusClass(s?: Status): string {
  if (!s) return "status-tag";
  if (s === "Released") return "status-tag status-released";
  if (s === "Pre-alpha") return "status-tag status-pre-alpha";
  if (s === "Concept") return "status-tag status-concept";
  return "status-tag status-active";
}

function RepoList({ items }: { items: Item[] }) {
  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      {items.map((it) => (
        <a
          key={it.name}
          href={it.href}
          className="repo-row"
          target="_blank"
          rel="noreferrer noopener"
        >
          <div>
            <div className="repo-name">{it.name}</div>
            {it.sub && <span className="repo-name-sub">{it.sub}</span>}
          </div>
          <div className="repo-desc">{it.desc}</div>
          {it.status && <span className={statusClass(it.status)}>{it.status}</span>}
        </a>
      ))}
    </div>
  );
}

export default function WorkPage() {
  return (
    <>
      {/* hero */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="eyebrow">Work</div>
          <h1>
            Six substrates,
            <br />
            the experiments shipping <span className="gradient-text">on top.</span>
          </h1>
          <p className="hero-lead">
            We own the floor — hardware, models, code, worlds, decisions, brand. Each layer is
            open source. The games and agents at the top are what walks out the front door.
          </p>
        </div>
      </section>

      {/* substrates */}
      <section className="section">
        <div className="container">
          <div className="eyebrow">The floor — six substrates</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            What we run on
          </h2>
          <p style={{ color: "var(--fg-secondary)", maxWidth: 720, marginBottom: "2rem" }}>
            Bottom to top. Hardware up through brand. Every layer is something we&apos;d need
            anyway, so we built it ourselves and open-sourced what fell out.
          </p>
          <RepoList items={SUBSTRATES} />
        </div>
      </section>

      {/* experiments */}
      <section className="section" style={{ background: "var(--surface-1)" }}>
        <div className="container">
          <div className="eyebrow">What walks out the front door</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            Experiments shipping on top
          </h2>
          <p style={{ color: "var(--fg-secondary)", maxWidth: 720, marginBottom: "2rem" }}>
            Games, simulators, specialized agents. The substrates exist so these can. Status
            tags below — pre-alpha if we&apos;re still proving it, released when you can use it.
          </p>
          <RepoList items={EXPERIMENTS} />
        </div>
      </section>

      {/* patterns */}
      <section className="section">
        <div className="container">
          <div className="eyebrow">Patterns to steal</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            What we open-source as we go
          </h2>
          <p style={{ color: "var(--fg-secondary)", maxWidth: 720, marginBottom: "2rem" }}>
            Per north-star P7 — infrastructure ships as patterns to study and steal, never as
            products. Fork, hack, ship. If something here would make your team faster, take it.
          </p>
          <RepoList items={PATTERNS} />
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="container-narrow" style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            Want this stack installed in your codebase?
          </h2>
          <p style={{ color: "var(--fg-secondary)", marginBottom: "2rem" }}>
            That&apos;s what the consulting service is for — pattern transfer, not retainer
            work. Browse the repos first; reach out when you want them installed correctly.
          </p>
          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/consulting" className="btn btn-primary">
              See the consulting service →
            </Link>
            <a
              href="https://github.com/protoLabsAI"
              target="_blank"
              rel="noreferrer noopener"
              className="btn"
            >
              Browse all repos
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
