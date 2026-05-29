import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";

import {
  HERO_HEADLINE_HIGHLIGHT,
  HERO_HEADLINE_PREFIX,
  HERO_LEDE,
} from "./_lib/marketing-copy";

// Opt out of static prerender. Two reasons:
//   1. `payload.find()` below queries the DB for the latest blog posts; with
//      the default behavior Next would freeze the result at build time and
//      new posts wouldn't appear until the next image rebuild.
//   2. middleware.ts rewrites this route's host (protolabs.consulting,
//      consulting.protolabs.studio) to /consulting — when the route is
//      fully prerendered, Next's standalone server serves the static HTML
//      directly without invoking middleware, and the rewrite never fires.
export const dynamic = "force-dynamic";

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

// The spine, top to bottom: orchestrate → execute → runtime → fleet, then
// the tools that fall out of running it.
const TOOLS = [
  { layer: "Orchestration", name: "protoWorkstacean", desc: "Event orchestrator and fleet switchboard. Routes work across the portfolio.", href: "https://github.com/protoLabsAI/protoWorkstacean" },
  { layer: "Execution", name: "protoMaker", desc: "The dark factory. Board → features → worktrees → PRs. 159 MCP tools.", href: "https://github.com/protoLabsAI/protoMaker" },
  { layer: "Runtime", name: "protoCLI", desc: "An AI agent that lives in your terminal; ships @protolabsai/sdk.", href: "https://github.com/protoLabsAI/protoCLI" },
  { layer: "Fleet", name: "protoAgent", desc: "Distributed A2A fleet-agent substrate on LangGraph.", href: "https://github.com/protoLabsAI/protoAgent" },
  { layer: "Review", name: "protoPatch", desc: "Review code. Patch bugs. Land PRs.", href: "https://github.com/protoLabsAI/protoPatch" },
  { layer: "Images", name: "protoBanana", desc: "Chat-native image generation + editing, open-source.", href: "https://github.com/protoLabsAI/protoBanana" },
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
            {HERO_HEADLINE_PREFIX}{" "}
            <span className="gradient-text">{HERO_HEADLINE_HIGHLIGHT}</span>
          </h1>
          <p className="hero-lead">{HERO_LEDE}</p>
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
