import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section, Stat, Stats } from "@protolabsai/ui/layout";
import { Check, Checks, Deliverable, Deliverables, Heading, Hero, HeroActions, Lead, SectionIntro, Step, Steps } from "@protolabsai/ui/marketing";

export const metadata = {
  title: "Consulting",
  description:
    "We install agent-first pipelines, voice-as-code systems, data + model infra, and self-hosted AI stacks. Pattern transfer, not retainer work.",
};

const DELIVERABLES = [
  {
    title: "Agent-first dev pipeline",
    body: "Orchestration for your codebase. Worktree isolation, named agents, antagonistic review, model routing, CI integration. Same shape as our dark factory, tuned to your code.",
  },
  {
    title: "Voice + content infrastructure",
    body: "JSON Schema → JSON specs → composed system prompts, drafting endpoints, corpus capture. Your team's voice becomes data.",
  },
  {
    title: "Data + model pipeline",
    body: "Eval suites, LiteLLM gateway, Langfuse observability, vLLM where it makes sense, fine-tuning prep. Owned-stack inference where you want it; smart routing where you don't.",
  },
  {
    title: "Self-hosted AI stack",
    body: "IaC for the homelab tier. Proxmox + Terraform + Ansible + Docker Compose + Caddy + Tailscale + Infisical. Same pattern we run on.",
  },
];

const AUDIENCE = [
  { label: "Engineering teams", body: "shipping software, looking to multiply throughput without multiplying headcount." },
  { label: "Technical founders", body: "who recognize agent orchestration as the shape and want it installed correctly the first time." },
  { label: "Studios and labs", body: "building their own owned-stack workflow." },
  { label: "Teams running ML", body: "that want eval + observability + fine-tuning infrastructure they can iterate on themselves." },
];

const REJECT = [
  { title: "Retainers.", body: "Engagements are scoped and end. The system is yours from there." },
  { title: "Code we won't ship to ourselves.", body: "Whatever we install passes the same gates we use." },
  { title: "Marketing-driven roadmaps.", body: "No features added to make demos look better." },
  { title: "One-size playbooks.", body: "Your codebase, your team. Every audit lands different." },
];

export default function ConsultingPage() {
  return (
    <>
      <Hero>
        <Container>
          <Eyebrow>Consulting</Eyebrow>
          <h1>We install the patterns. You ship the work.</h1>
          <Lead>
            The hard part isn&apos;t the tool. It&apos;s learning to think in terms of
            orchestration instead of implementation, data instead of intuition, owned stacks
            instead of rented ones. That&apos;s what we transfer.
          </Lead>
          <HeroActions>
            <a href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry" className="pl-btn pl-btn--primary">
              hello@protolabs.consulting
            </a>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="pl-btn">
              GitHub
            </a>
          </HeroActions>

          <div style={{ marginTop: "2rem" }}>
            <Stats>
              <Stat value="6,795" label="PRs merged" />
              <Stat value="14,000+" label="contributions, past year" />
              <Stat value="82" label="repos · 26 open source" />
              <Stat value="$8.56" label="avg agent cost / feature" />
            </Stats>
          </div>
        </Container>
      </Hero>

      <Section>
        <Container>
          <Eyebrow>Problem</Eyebrow>
          <Heading>The gap isn&apos;t tools. It&apos;s architecture.</Heading>
          <SectionIntro>
            Most teams trying agents are still running a human-shaped workflow underneath —
            humans decomposing tasks, humans reviewing each diff, humans holding the gates. Diff
            quality goes up; throughput doesn&apos;t.
          </SectionIntro>
          <SectionIntro style={{ marginBottom: 0 }}>
            Moving past that needs concrete decisions: how to decompose work so agents can own
            a feature; where to put trust boundaries; what to automate, what to keep human, and
            the failure modes both create. None of those decisions are in a vendor doc.
          </SectionIntro>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>What you get</Eyebrow>
          <Deliverables>
            {DELIVERABLES.map((d) => (
              <Deliverable key={d.title} title={d.title}>
                {d.body}
              </Deliverable>
            ))}
          </Deliverables>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>How it works</Eyebrow>
          <Steps>
            <Step n="01" title="Audit">
              Read codebase, CI, team structure, current workflow. What can be automated
              today, what needs architectural change, what stays human. Concrete assessment,
              not a generic playbook.
            </Step>
            <Step n="02" title="Install">
              Architect and stand up the pipeline alongside your team. Agents tuned to your
              code, gates wired into your CI, observability hooked into your stack. Every
              decision made in the open so your team understands it.
            </Step>
            <Step n="03" title="Transfer">
              Your team runs it. We&apos;re available for questions. No vendor lock-in, no
              recurring fees, no dependency on us shipping something for you to keep working.
            </Step>
          </Steps>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Who this is for</Eyebrow>
          <Checks>
            {AUDIENCE.map((a) => (
              <Check key={a.label}>
                <strong>{a.label}</strong> {a.body}
              </Check>
            ))}
          </Checks>
          <SectionIntro style={{ marginTop: "1.5rem", marginBottom: 0 }}>
            If you need someone to convince leadership AI matters, we&apos;re not the right
            engagement. We work with teams that already know.
          </SectionIntro>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>What we don&apos;t do</Eyebrow>
          <Checks>
            {REJECT.map((r) => (
              <Check key={r.title} mark="—">
                <strong>{r.title}</strong> {r.body}
              </Check>
            ))}
          </Checks>
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>Start</Eyebrow>
          <SectionIntro>
            One email opens a 30-minute scoping call. Free. No deck — just your architecture and ours.
          </SectionIntro>
          <HeroActions>
            <a href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry" className="pl-btn pl-btn--primary">
              hello@protolabs.consulting
            </a>
            <Link href="/work" className="pl-btn">See the work</Link>
          </HeroActions>
        </Container>
      </Section>
    </>
  );
}
