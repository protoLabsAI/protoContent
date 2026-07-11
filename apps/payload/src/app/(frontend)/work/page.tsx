import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Row, Section } from "@protolabsai/ui/layout";
import { Hero, HeroActions, Lead, SectionIntro } from "@protolabsai/ui/marketing";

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

// Tools — the substrates we build on, bespoke to us, all public + forkable.
// protoAgent is the engine now; protoCLI the runtime; protoWorkstacean
// (orchestration) is winding down, so it sits last.
const TOOLS: Item[] = [
  { name: "protoAgent", desc: "The adaptable engine. Lean A2A core on LangGraph; grows by git-URL plugins, on-demand skills, and delegated agents — capability without forks.", href: "https://github.com/protoLabsAI/protoAgent", status: "Active" },
  { name: "protoCLI", desc: "An AI agent that lives in your terminal; ships @protolabsai/sdk.", href: "https://github.com/protoLabsAI/protoCLI", status: "Active" },
  { name: "release-tools", desc: "Reusable release-notes generator + Discord embed action. Used across every protoLabs repo.", href: "https://github.com/protoLabsAI/release-tools", status: "Released" },
  { name: "protoWorkstacean", desc: "Event orchestrator and fleet switchboard. Intakes lifecycle + external events and routes work across the portfolio.", href: "https://github.com/protoLabsAI/protoWorkstacean", status: "Active" },
];

// Experiments — patterns people can follow, not products. What we build
// with the tools. Public ones link; in-development ones are named.
const EXPERIMENTS: Item[] = [
  { name: "ORBIS", desc: "Voice-first AI companion. An orb that talks, remembers you, and routes the heavy lifting to your agents.", href: "https://orbis.protolabs.studio", status: "Active" },
  { name: "mythxengine-rpg", desc: "A TTRPG world-and-story generator on the mythxengine SDK. Generate a world, then play it.", href: "https://mythxengine.com", status: "Active" },
  { name: "mythxengine-sdk", desc: "Deterministic multi-agent worlds in Rust. Genre-agnostic; games are packs.", href: "https://github.com/protoLabsAI/mythxengine-sdk", status: "In progress" },
  { name: "protoBanana", desc: "Chat-native image generation + editing — an OpenAI-compatible provider over ComfyUI.", href: "https://github.com/protoLabsAI/protoBanana", status: "Active" },
  { name: "rabbit-hole", desc: "Multi-source research agent. Takes a topic and a budget; builds a knowledge graph.", href: "https://github.com/protoLabsAI/rabbit-hole.io", status: "Released" },
  { name: "PilotProtocol", desc: "Mech-vs-mech agent battling on a hex grid. Click-through replay shows each model's reasoning.", status: "Pre-alpha" },
  { name: "protoLab", desc: "LLM eval, training, inference. CUDA-graph + quantization findings on Blackwell.", status: "Active" },
];

function RepoList({ items }: { items: Item[] }) {
  return (
    <div>
      {items.map((it) => (
        <Row
          key={it.name}
          label={it.name}
          desc={it.desc}
          status={it.status?.toLowerCase()}
          href={it.href}
          external={Boolean(it.href)}
        />
      ))}
    </div>
  );
}

export default function WorkPage() {
  return (
    <>
      <Hero>
        <Container>
          <Eyebrow>Work</Eyebrow>
          <h1>The tools, and what we build with them.</h1>
          <Lead>
            Tools are built for our own use first — forkable, bespoke to us. Experiments are
            what we build with them: patterns to study, not products to buy.
          </Lead>
        </Container>
      </Hero>

      <Section>
        <Container>
          <Eyebrow>Tools</Eyebrow>
          <SectionIntro>
            The engine and the runtime, plus the supporting tools that fall out of running
            them. Built for our own use; fork what&apos;s useful.
          </SectionIntro>
          <RepoList items={TOOLS} />
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Experiments</Eyebrow>
          <SectionIntro>
            What the tools produce. Patterns to learn from — repos open as they mature.
          </SectionIntro>
          <RepoList items={EXPERIMENTS} />
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Work with us</Eyebrow>
          <SectionIntro>
            Consulting is pattern transfer, not retainer work. Take what&apos;s useful for free, or
            bring us in to do it with you.
          </SectionIntro>
          <HeroActions>
            <Link href="/consulting" className="pl-btn pl-btn--primary">Consulting</Link>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="pl-btn">
              All repos
            </a>
          </HeroActions>
        </Container>
      </Section>
    </>
  );
}
