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
  { layer: "Brand", name: "studio-brand", desc: "Voice-as-code, corpus capture, content pipeline.", href: "https://github.com/protoLabsAI/studio-brand" },
  { layer: "Engineering", name: "protoMaker", desc: "Multi-agent dev orchestration. Worktree isolation, named agents.", href: "https://github.com/protoLabsAI/protoMaker" },
  { layer: "Worlds", name: "mythxengine-sdk", desc: "Deterministic multi-agent worlds in Rust. Games are packs.", href: "https://github.com/protoLabsAI/mythxengine-sdk" },
  { layer: "Planning", name: "protoLedger", desc: "Idea-to-MVP pipeline with hard-gated decision records.", href: "https://github.com/protoLabsAI/protoLedger" },
  { layer: "Models", name: "protoLab", desc: "LLM eval, training, inference. LiteLLM gateway, Langfuse, vLLM.", href: "https://github.com/protoLabsAI/protoLab" },
  { layer: "Infra", name: "homelab-iac", desc: "Self-hosted Proxmox cluster. Terraform + Ansible + Docker Compose.", href: "https://github.com/protoLabsAI/homelab-iac" },
];

const EXPERIMENTS = [
  { name: "PilotProtocol", blurb: "Mech-vs-mech agent battling on a hex grid. Click-through replay viewer.", href: "https://github.com/protoLabsAI" },
  { name: "MythXEngine", blurb: "AI-driven TTRPG world & story generator. Built on mythxengine-sdk.", href: "https://github.com/protoLabsAI/mythxengine-sdk" },
  { name: "protoPen", blurb: "Autonomous security research + pen-testing. Hardware-in-the-loop.", href: "https://github.com/protoLabsAI/protoPen" },
];

export default async function HomePage() {
  const posts = await recentBlogPosts();

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="eyebrow">protoLabs.studio</div>
          <h1>
            We build systems that build <span className="gradient-text">themselves.</span>
          </h1>
          <p className="hero-lead">
            An indie studio with an open-source habit. Six substrates we own end-to-end, the
            games and experiments they ship, and a community of practitioners doing the same.
          </p>
          <div className="hero-cta">
            <Link href="/blog" className="btn btn-primary">Breakdowns</Link>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="btn">
              GitHub
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Substrates</div>
          <div>
            {SUBSTRATES.map((s) => (
              <a key={s.name} href={s.href} className="row" target="_blank" rel="noreferrer noopener">
                <span className="row-label">{s.layer}</span>
                <span>
                  <div className="row-name">{s.name}</div>
                  <div className="row-desc">{s.desc}</div>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Experiments</div>
          <div>
            {EXPERIMENTS.map((e) => (
              <a key={e.name} href={e.href} className="row" target="_blank" rel="noreferrer noopener">
                <span className="row-label">{e.name}</span>
                <span className="row-desc">{e.blurb}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Recent</div>
          {posts.length === 0 ? (
            <div className="empty">No posts yet.</div>
          ) : (
            <div className="post-list">
              {posts.map((p) => (
                <Link
                  key={p.id}
                  href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                  className="post-list-item"
                >
                  <div className="post-meta">
                    {(p.published_date ?? p.scheduled_date)?.slice(0, 10)}
                  </div>
                  <div className="post-title">{p.title}</div>
                  {p.excerpt && <div className="post-excerpt">{p.excerpt}</div>}
                </Link>
              ))}
            </div>
          )}
          <div style={{ marginTop: "1.25rem" }}>
            <Link href="/blog" className="btn">All posts →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
