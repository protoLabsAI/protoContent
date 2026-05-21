import Link from "next/link";

export const metadata = {
  title: "Consulting",
  description:
    "We install agent-first pipelines, voice-as-code systems, data + model infra, and self-hosted AI stacks. Pattern transfer, not retainer work.",
};

const DELIVERABLES = [
  {
    title: "Agent-first dev pipeline",
    body: "Orchestration architecture for your codebase. Worktree isolation, named-agent teams, antagonistic review, model routing, CI integration. Same shape as our own dark factory — tuned to your code, your conventions, your gates.",
  },
  {
    title: "Voice + content infrastructure",
    body: "Spec-driven brand voice (JSON Schema → JSON specs → composed system prompts), drafting endpoints, corpus capture for eventual fine-tuning. Your team's voice becomes data, not a Notion doc.",
  },
  {
    title: "Data + model pipeline",
    body: "Eval suites, LiteLLM gateway, observability via Langfuse, vLLM where it makes sense, fine-tuning prep. Owned-stack inference for the workloads that need it; smart routing for the ones that don't.",
  },
  {
    title: "Self-hosted AI stack",
    body: "IaC for the homelab tier — Proxmox + Terraform + Ansible + Docker Compose + Caddy + Tailscale + Infisical. The same pattern we run on. You leave with infrastructure you own end-to-end.",
  },
];

const FILTER_BULLETS = [
  {
    label: "Engineering teams",
    body: "shipping software already, looking to multiply throughput without multiplying headcount.",
  },
  {
    label: "Technical founders",
    body: "with an audience or a product, who recognize agent orchestration as the shape and want it installed correctly the first time.",
  },
  {
    label: "Studios and labs",
    body: "building their own owned-stack AI workflow — research, content, simulation, or production code.",
  },
  {
    label: "Teams running ML",
    body: "that want eval + observability + fine-tuning infrastructure they can iterate on themselves.",
  },
];

export default function ConsultingPage() {
  return (
    <>
      {/* hero */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="eyebrow">Consulting</div>
          <h1>
            We install the <span className="gradient-text">patterns.</span>
            <br />
            You ship the work.
          </h1>
          <p className="hero-lead">
            The hard part isn&apos;t the tool. It&apos;s learning to think in terms of
            orchestration instead of implementation, data instead of intuition, owned stacks
            instead of rented ones. That&apos;s what we transfer.
          </p>
          <div className="hero-cta">
            <a
              href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry"
              className="btn btn-primary"
            >
              Start a conversation →
            </a>
            <a
              href="https://github.com/protoLabsAI"
              target="_blank"
              rel="noreferrer noopener"
              className="btn"
            >
              Browse the patterns
            </a>
          </div>
        </div>
      </section>

      {/* stats bar */}
      <div className="container">
        <div className="stats-bar">
          <div>
            <div className="stat-num">4,000+</div>
            <div className="stat-label">commits shipped</div>
          </div>
          <div>
            <div className="stat-num">1,700+</div>
            <div className="stat-label">PRs merged</div>
          </div>
          <div>
            <div className="stat-num">$8.56</div>
            <div className="stat-label">avg agent cost / feature</div>
          </div>
          <div>
            <div className="stat-num">6</div>
            <div className="stat-label">substrates we run on</div>
          </div>
        </div>
      </div>

      {/* the problem */}
      <section className="section">
        <div className="container-narrow">
          <div className="eyebrow">The problem</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1.25rem" }}>
            The gap isn&apos;t tools. It&apos;s architecture.
          </h2>
          <p style={{ color: "var(--fg-secondary)", marginBottom: "1rem" }}>
            Most teams trying agents are still running a human-shaped workflow under it — humans
            decomposing tasks, humans reviewing each diff, humans holding the gates. The diff
            quality goes up; the throughput doesn&apos;t.
          </p>
          <p style={{ color: "var(--fg-secondary)", marginBottom: "1rem" }}>
            Moving past that needs concrete decisions: how to decompose work so agents can
            actually own a feature; where to put trust boundaries; what to automate, what to keep
            human, and the failure modes both create. None of those decisions are in a vendor
            doc. They come from running the loop.
          </p>
          <p style={{ color: "var(--fg-muted)", fontSize: 14 }}>
            We&apos;ve been running ours for two years across six substrates. The patterns are
            open source. The transfer is the service.
          </p>
        </div>
      </section>

      {/* what you get */}
      <section className="section" style={{ background: "var(--surface-1)" }}>
        <div className="container">
          <div className="eyebrow">What you get</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "2rem" }}>
            A working pipeline. Not a slide deck.
          </h2>
          <div className="grid grid-2">
            {DELIVERABLES.map((d) => (
              <div className="card" key={d.title}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <span className="check-icon" aria-hidden="true">
                    ✓
                  </span>
                  <div className="card-title" style={{ margin: 0 }}>
                    {d.title}
                  </div>
                </div>
                <div className="card-body">{d.body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section className="section">
        <div className="container-narrow">
          <div className="eyebrow">How it works</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "2rem" }}>
            Three phases. Operational in weeks.
          </h2>

          <div className="step-row">
            <div className="step-num">1</div>
            <div>
              <h3>Audit</h3>
              <p>
                We read your codebase, CI, team structure, and current workflow end-to-end. What
                can be automated today, what needs architectural change, what stays human. The
                output is a concrete assessment for *your* system — never a generic playbook.
              </p>
            </div>
          </div>

          <div className="step-row">
            <div className="step-num">2</div>
            <div>
              <h3>Install</h3>
              <p>
                We architect and stand up the pipeline alongside your team — agents tuned to your
                code, gates wired into your CI, observability hooked into your stack. Every
                decision is made in the open so your team understands it, not just sees it.
              </p>
            </div>
          </div>

          <div className="step-row">
            <div className="step-num">3</div>
            <div>
              <h3>Transfer</h3>
              <p>
                Your team runs the pipeline. We&apos;re available for questions, but ownership is
                yours from the day we leave. No vendor lock-in. No recurring fees. No dependency
                on us shipping something for you to keep working.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* who this is for */}
      <section className="section" style={{ background: "var(--surface-1)" }}>
        <div className="container-narrow">
          <div className="eyebrow">Who this is for</div>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1.5rem" }}>
            Teams that ship software and want the patterns installed correctly.
          </h2>
          <div style={{ marginBottom: "1.5rem" }}>
            {FILTER_BULLETS.map((b) => (
              <div className="check-row" key={b.label}>
                <span className="check-icon" aria-hidden="true">
                  ✓
                </span>
                <p>
                  <strong>{b.label}</strong> {b.body}
                </p>
              </div>
            ))}
          </div>
          <p style={{ color: "var(--fg-muted)", fontSize: 14 }}>
            If you need someone to convince leadership that AI matters, we&apos;re not the right
            engagement. We work with teams that already know.
          </p>
        </div>
      </section>

      {/* about / what we don't do */}
      <section className="section">
        <div className="container-narrow">
          <div className="eyebrow">What we don&apos;t do</div>
          <h2 style={{ fontSize: "clamp(1.3rem, 2.5vw, 1.75rem)", marginBottom: "1rem" }}>
            Clarity beats scope creep.
          </h2>
          <ul style={{ color: "var(--fg-secondary)", paddingLeft: "1.25rem", lineHeight: 1.7 }}>
            <li>
              <strong style={{ color: "var(--fg)" }}>Retainers.</strong> Engagements are scoped
              and end. The system is yours from there.
            </li>
            <li>
              <strong style={{ color: "var(--fg)" }}>Code we won&apos;t ship to ourselves.</strong>{" "}
              Whatever we install in your codebase passes the same gates we use on ours.
            </li>
            <li>
              <strong style={{ color: "var(--fg)" }}>Marketing-driven roadmaps.</strong> We won&apos;t
              add a feature so the demo looks better. Patterns first; demos follow.
            </li>
            <li>
              <strong style={{ color: "var(--fg)" }}>One-size-fits-all playbooks.</strong> Your
              codebase, your team, your audience — every audit lands different.
            </li>
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="container-narrow" style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "clamp(1.5rem, 3vw, 2rem)", marginBottom: "1rem" }}>
            Ready to install the pattern?
          </h2>
          <p style={{ color: "var(--fg-secondary)", marginBottom: "2rem" }}>
            One email opens a 30-minute scoping call. Free. No deck, no slides — just your
            architecture and ours.
          </p>
          <a
            href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry"
            className="btn btn-primary"
          >
            hello@protolabs.consulting →
          </a>
          <p style={{ marginTop: "1.5rem", color: "var(--fg-muted)", fontSize: 13 }}>
            Also reachable via the studio&apos;s GitHub (
            <Link href="https://github.com/protoLabsAI">@protoLabsAI</Link>) or Discord.
          </p>
        </div>
      </section>
    </>
  );
}
