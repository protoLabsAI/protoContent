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

const TOOLS = [
  { layer: "Orchestration", name: "protoMaker", desc: "Multi-agent dev orchestration. Worktree isolation, named agents, 159 MCP tools.", href: "https://github.com/protoLabsAI/protoMaker" },
  { layer: "Terminal", name: "protoCLI", desc: "An AI agent that lives in your terminal.", href: "https://github.com/protoLabsAI/protoCLI" },
  { layer: "Bus", name: "protoWorkstacean", desc: "An opinionated pluggable pubsub bus for agentic action.", href: "https://github.com/protoLabsAI/protoWorkstacean" },
  { layer: "Review", name: "protoPatch", desc: "Review code. Patch bugs. Land PRs.", href: "https://github.com/protoLabsAI/protoPatch" },
  { layer: "Brand", name: "studio-brand", desc: "Voice-as-code, corpus capture, content pipeline.", href: "https://github.com/protoLabsAI/studio-brand" },
];

const EXPERIMENTS = [
  { name: "protoVoice", blurb: "Full-duplex voice agent. Whisper + Kokoro + vLLM, adaptive barge-in.", href: "https://github.com/protoLabsAI/protoVoice" },
  { name: "rabbit-hole", blurb: "Multi-source research agent. A topic + a budget; out comes a knowledge graph.", href: "https://github.com/protoLabsAI/rabbit-hole.io" },
  { name: "mythxengine-sdk", blurb: "Deterministic multi-agent worlds in Rust. Games are packs.", href: "https://github.com/protoLabsAI" },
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
            An indie studio with an open-source habit. Hardware through brand, all open.
            Games, agents, and patterns shipping on top.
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
          <div className="eyebrow">Tools</div>
          <div>
            {TOOLS.map((s) => (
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
