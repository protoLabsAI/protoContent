import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";

import {
  HERO_HEADLINE_HIGHLIGHT,
  HERO_HEADLINE_PREFIX,
  HERO_LEDE,
} from "./_lib/marketing-copy";
import { Empty, Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Row, Section } from "@protolabsai/ui/layout";
import { GradientText, Hero, HeroActions, Lead, PostItem, PostList } from "@protolabsai/ui/marketing";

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
  { layer: "Images", name: "protoBanana", desc: "Chat-native image generation + editing, open-source.", href: "https://github.com/protoLabsAI/protoBanana" },
];

const EXPERIMENTS = [
  { name: "ORBIS", blurb: "Voice-first AI companion. An orb that talks, remembers you, and routes the heavy lifting to your agents. Live.", href: "https://orbis.protolabs.studio" },
  { name: "protoVoice", blurb: "Full-duplex voice agent. Whisper + Kokoro + vLLM, adaptive barge-in.", href: "https://github.com/protoLabsAI/protoVoice" },
  { name: "rabbit-hole", blurb: "Multi-source research agent. A topic + a budget; out comes a knowledge graph.", href: "https://github.com/protoLabsAI/rabbit-hole.io" },
  { name: "mythxengine-sdk", blurb: "Deterministic multi-agent worlds in Rust. Games are packs.", href: "https://github.com/protoLabsAI/mythxengine" },
];

export default async function HomePage() {
  const posts = await recentBlogPosts();

  return (
    <>
      <Hero>
        <Container>
          <Eyebrow>protoLabs.studio</Eyebrow>
          <h1>
            {HERO_HEADLINE_PREFIX}{" "}
            <GradientText>{HERO_HEADLINE_HIGHLIGHT}</GradientText>
          </h1>
          <Lead>{HERO_LEDE}</Lead>
          <HeroActions>
            <Link href="/blog" className="pl-btn pl-btn--primary">Breakdowns</Link>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="pl-btn">
              GitHub
            </a>
          </HeroActions>
        </Container>
      </Hero>

      <Section>
        <Container>
          <Eyebrow>Tools</Eyebrow>
          <div>
            {TOOLS.map((s) => (
              <Row key={s.name} label={s.layer} name={s.name} desc={s.desc} href={s.href} external />
            ))}
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Experiments</Eyebrow>
          <div>
            {EXPERIMENTS.map((e) => (
              <Row key={e.name} label={e.name} desc={e.blurb} href={e.href} external />
            ))}
          </div>
          <div style={{ marginTop: "1.25rem" }}>
            <Link href="/work" className="pl-btn">All the work →</Link>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Recent</Eyebrow>
          {posts.length === 0 ? (
            <Empty>No posts yet.</Empty>
          ) : (
            <PostList>
              {posts.map((p) => (
                <PostItem
                  key={p.id}
                  href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                  meta={(p.published_date ?? p.scheduled_date)?.slice(0, 10)}
                  title={p.title}
                  excerpt={p.excerpt ?? undefined}
                />
              ))}
            </PostList>
          )}
          <div style={{ marginTop: "1.25rem" }}>
            <Link href="/blog" className="pl-btn">All posts →</Link>
          </div>
        </Container>
      </Section>
    </>
  );
}
