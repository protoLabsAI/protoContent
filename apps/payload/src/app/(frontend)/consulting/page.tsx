import Link from "next/link";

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
      <section className="hero">
        <div className="container">
          <div className="eyebrow">Consulting</div>
          <h1>We install the patterns. You ship the work.</h1>
          <p className="hero-lead">
            The hard part isn&apos;t the tool. It&apos;s learning to think in terms of
            orchestration instead of implementation, data instead of intuition, owned stacks
            instead of rented ones. That&apos;s what we transfer.
          </p>
          <div className="hero-cta">
            <a href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry" className="btn btn-primary">
              hello@protolabs.consulting
            </a>
            <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener" className="btn">
              GitHub
            </a>
          </div>

          <div className="stats">
            <div>
              <div className="stat-num">6,795</div>
              <div className="stat-label">PRs merged</div>
            </div>
            <div>
              <div className="stat-num">14,000+</div>
              <div className="stat-label">contributions, past year</div>
            </div>
            <div>
              <div className="stat-num">82</div>
              <div className="stat-label">repos · 26 open source</div>
            </div>
            <div>
              <div className="stat-num">$8.56</div>
              <div className="stat-label">avg agent cost / feature</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Problem</div>
          <h2>The gap isn&apos;t tools. It&apos;s architecture.</h2>
          <p className="section-intro">
            Most teams trying agents are still running a human-shaped workflow underneath —
            humans decomposing tasks, humans reviewing each diff, humans holding the gates. Diff
            quality goes up; throughput doesn&apos;t.
          </p>
          <p className="section-intro" style={{ marginBottom: 0 }}>
            Moving past that needs concrete decisions: how to decompose work so agents can own
            a feature; where to put trust boundaries; what to automate, what to keep human, and
            the failure modes both create. None of those decisions are in a vendor doc.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">What you get</div>
          <div className="deliverables">
            {DELIVERABLES.map((d) => (
              <div key={d.title} className="deliverable">
                <div className="deliverable-title">{d.title}</div>
                <div className="deliverable-body">{d.body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">How it works</div>
          <div className="steps">
            <div className="step">
              <div className="step-num">01</div>
              <div>
                <div className="step-title">Audit</div>
                <div className="step-body">
                  Read codebase, CI, team structure, current workflow. What can be automated
                  today, what needs architectural change, what stays human. Concrete assessment,
                  not a generic playbook.
                </div>
              </div>
            </div>
            <div className="step">
              <div className="step-num">02</div>
              <div>
                <div className="step-title">Install</div>
                <div className="step-body">
                  Architect and stand up the pipeline alongside your team. Agents tuned to your
                  code, gates wired into your CI, observability hooked into your stack. Every
                  decision made in the open so your team understands it.
                </div>
              </div>
            </div>
            <div className="step">
              <div className="step-num">03</div>
              <div>
                <div className="step-title">Transfer</div>
                <div className="step-body">
                  Your team runs it. We&apos;re available for questions. No vendor lock-in, no
                  recurring fees, no dependency on us shipping something for you to keep working.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Who this is for</div>
          <div className="checks">
            {AUDIENCE.map((a) => (
              <div key={a.label} className="check">
                <span className="check-mark">✓</span>
                <span>
                  <strong>{a.label}</strong> {a.body}
                </span>
              </div>
            ))}
          </div>
          <p className="section-intro" style={{ marginTop: "1.5rem", marginBottom: 0 }}>
            If you need someone to convince leadership AI matters, we&apos;re not the right
            engagement. We work with teams that already know.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">What we don&apos;t do</div>
          <div className="checks">
            {REJECT.map((r) => (
              <div key={r.title} className="check">
                <span className="check-mark">—</span>
                <span>
                  <strong>{r.title}</strong> {r.body}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="eyebrow">Start</div>
          <p className="section-intro">
            One email opens a 30-minute scoping call. Free. No deck — just your architecture and ours.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <a href="mailto:hello@protolabs.consulting?subject=Consulting%20inquiry" className="btn btn-primary">
              hello@protolabs.consulting
            </a>
            <Link href="/work" className="btn">See the work</Link>
          </div>
        </div>
      </section>
    </>
  );
}
