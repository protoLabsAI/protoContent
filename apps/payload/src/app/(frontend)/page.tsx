import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";

type PublicationSummary = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  scheduled_date?: string | null;
  published_date?: string | null;
  channel: string;
};

async function recentBlogPosts(): Promise<PublicationSummary[]> {
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "publications",
      where: {
        and: [
          { channel: { equals: "blog" } },
          { pub_status: { equals: "published" } },
        ],
      },
      sort: "-published_date",
      limit: 3,
    });
    return result.docs as unknown as PublicationSummary[];
  } catch {
    return [];
  }
}

const SUBSTRATES = [
  {
    layer: "Brand",
    name: "studio-brand",
    desc: "Voice-as-code, corpus capture, content pipeline. The communication substrate.",
    href: "https://github.com/protoLabsAI/studio-brand",
  },
  {
    layer: "Engineering",
    name: "protoMaker",
    desc: "Multi-agent dev orchestration. Named agents, worktree isolation, the dark factory.",
    href: "https://github.com/protoLabsAI/protoMaker",
  },
  {
    layer: "Worlds",
    name: "mythxengine-sdk",
    desc: "Deterministic multi-agent worlds in Rust. Genre-agnostic substrate; games are packs.",
    href: "https://github.com/protoLabsAI/mythxengine-sdk",
  },
  {
    layer: "Planning",
    name: "protoLedger",
    desc: "Idea-to-MVP pipeline with hard-gated decision records.",
    href: "https://github.com/protoLabsAI/protoLedger",
  },
  {
    layer: "Models",
    name: "protoLab",
    desc: "LLM eval, training, inference infra. Local gateway, Langfuse, vLLM, 192 GB of GPU.",
    href: "https://github.com/protoLabsAI/protoLab",
  },
  {
    layer: "Infra",
    name: "homelab-iac",
    desc: "Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose. The literal floor.",
    href: "https://github.com/protoLabsAI/homelab-iac",
  },
];

const EXPERIMENTS = [
  {
    name: "PilotProtocol",
    blurb:
      "Mech-vs-mech agent battling on a hex grid. LLM agents reason in real time; click-through replay viewer shows what each model was thinking.",
    href: "https://github.com/protoLabsAI",
  },
  {
    name: "MythXEngine",
    blurb:
      "AI-driven TTRPG world & story generator. Built on the mythxengine-sdk Rust substrate.",
    href: "https://github.com/protoLabsAI/mythxengine-sdk",
  },
  {
    name: "protoPen",
    blurb:
      "Autonomous security research + pen-testing. LangGraph + hardware (PortaPack H4M, Flipper Zero, WiFi Marauder).",
    href: "https://github.com/protoLabsAI/protoPen",
  },
];

export default async function HomePage() {
  const posts = await recentBlogPosts();

  return (
    <>
      {/* hero */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="eyebrow">An AI-native indie studio with an open-source habit</div>
          <h1>
            We build systems that build <span className="gradient-text">themselves.</span>
          </h1>
          <p className="hero-lead">
            Most AI work runs on someone else&apos;s stack. We went the other way — six substrates
            we own end-to-end, the games and experiments they ship, and a growing community of
            practitioners doing the same.
          </p>
          <div className="hero-cta">
            <Link href="/blog" className="btn btn-primary">
              Read the breakdowns
            </Link>
            <a
              href="https://github.com/protoLabsAI"
              target="_blank"
              rel="noreferrer noopener"
              className="btn"
            >
              Browse the repos
            </a>
          </div>
        </div>
      </section>

      {/* substrates */}
      <section className="section">
        <div className="container">
          <div className="eyebrow">What we own</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            Six substrates, top to bottom
          </h2>
          <p style={{ color: "var(--fg-secondary)", maxWidth: 640, marginBottom: "2rem" }}>
            Hardware up through brand. Every layer is open source — patterns to study and steal,
            not products to wait on.
          </p>
          <div className="substrate-list">
            {SUBSTRATES.map((s) => (
              <a
                key={s.name}
                href={s.href}
                className="substrate-row"
                target="_blank"
                rel="noreferrer noopener"
              >
                <span className="substrate-tag">{s.layer}</span>
                <span className="substrate-name">{s.name}</span>
                <span className="substrate-desc">{s.desc}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* experiments */}
      <section className="section" style={{ background: "var(--surface-1)" }}>
        <div className="container">
          <div className="eyebrow">What walks out the front door</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            Experiments shipped on top
          </h2>
          <p style={{ color: "var(--fg-secondary)", maxWidth: 640, marginBottom: "2rem" }}>
            Games, simulators, specialized agents. The substrates exist so these can.
          </p>
          <div className="grid grid-3">
            {EXPERIMENTS.map((e) => (
              <a
                key={e.name}
                href={e.href}
                target="_blank"
                rel="noreferrer noopener"
                className="card-link"
              >
                <div className="card">
                  <div className="card-meta">{e.name}</div>
                  <div className="card-body">{e.blurb}</div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* latest posts */}
      <section className="section">
        <div className="container">
          <div className="eyebrow">From the blog</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1.5rem" }}>
            Latest breakdowns
          </h2>
          {posts.length === 0 ? (
            <div className="placeholder">
              No posts published yet. The pipeline is live — first piece lands soon.
            </div>
          ) : (
            <div className="grid grid-3">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                  className="card-link"
                >
                  <div className="card">
                    <div className="card-meta">
                      {(p.published_date ?? p.scheduled_date)?.slice(0, 10)}
                    </div>
                    <div className="card-title">{p.title}</div>
                    {p.excerpt && <div className="card-body">{p.excerpt}</div>}
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div style={{ marginTop: "1.5rem" }}>
            <Link href="/blog" className="btn">
              All posts →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
