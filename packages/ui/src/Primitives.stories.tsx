import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Avatar, AvatarGroup, Badge, Banner, Button, Callout, Chip, Count, Divider, Kbd, Tag, TextLink } from "./primitives";

// Small inline glyphs for the Chip stories (currentColor, so the chip tints them).
const FileIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M4 2h5l3 3v9H4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M9 2v3h3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);
const CodeIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M6 5 3 8l3 3m4-6 3 3-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M8 5v3l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const DismissIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
    <path d="M3 3l6 6m0-6l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const meta: Meta = { title: "Components/Primitives/Atoms" };
export default meta;
type Story = StoryObj;

export const Avatars: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      <Avatar name="Jon Reed" />
      <Avatar name="Cindi Vox" size={40} />
      <Avatar name="ORBIS" size={22} />
      <AvatarGroup>
        <Avatar name="Jon Reed" />
        <Avatar name="Cindi Vox" />
        <Avatar name="Beads" />
        <Avatar name="+3" />
      </AvatarGroup>
    </div>
  ),
};

export const Tags: Story = {
  render: () => {
    function Demo() {
      const [tags, setTags] = useState(["streaming", "a2a", "voice", "router"]);
      return (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Tag>read-only</Tag>
          {tags.map((t) => (
            <Tag key={t} onRemove={() => setTags((ts) => ts.filter((x) => x !== t))}>
              {t}
            </Tag>
          ))}
        </div>
      );
    }
    return <Demo />;
  },
};

export const Counts: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      {/* Default numeric — an unread / tab count. */}
      <Count>3</Count>
      {/* A frequency count — the same pill carrying a "×N" occurrence tally. */}
      <Count>×12</Count>
      {/* The rail variant — the position delta used on the vertical SurfaceRail. */}
      <Count variant="rail">9+</Count>
    </div>
  ),
};

export const Callouts: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 560 }}>
      <Callout title="note">The deps stage copied node_modules for the wrong packages. In-place install fixed it.</Callout>
      <Callout tone="success" title="shipped">Image build green after the sixth attempt. Deployed to the studio stack.</Callout>
      <Callout tone="warning" title="heads up">main is protected — every change lands via PR, admins included.</Callout>
      <Callout tone="error" title="rejected">Paid tiers, gated features, microtransactions. PWYW + donations only.</Callout>
      <Callout tone="info" title="context">Voice lives in JSON Schema and composes into the system prompt.</Callout>
    </div>
  ),
};

export const Banners: Story = {
  render: () => {
    function Demo() {
      const [dismissed, setDismissed] = useState(false);
      return (
        <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
          {/* The motivating case: a stopped agent, recoverable in one click. */}
          <Banner
            tone="warning"
            title="agent stopped"
            action={
              <Button size="sm" variant="primary">
                Start
              </Button>
            }
          >
            Roxy isn’t running — start her to load this view.
          </Banner>
          <Banner tone="info" title="update ready" action={<Button size="sm">Reload</Button>}>
            A new desktop build (v0.87.0) is available.
          </Banner>
          <Banner tone="success" title="connected">Fleet supervisor is live; 2 members reachable.</Banner>
          <Banner tone="error" title="gateway down" action={<Button size="sm">Retry</Button>}>
            The model gateway returned 503 — recall degraded to keyword-only.
          </Banner>
          {!dismissed && (
            <Banner tone="neutral" onDismiss={() => setDismissed(true)}>
              A plain, dismissible banner — no tone, no title, just a message and a ✕.
            </Banner>
          )}
        </div>
      );
    }
    return <Demo />;
  },
};

/** Live-region semantics are chosen DELIBERATELY, never inferred from the visual
 *  tone (WCAG 4.1.3). The default is `role="status"` (a polite live region) for
 *  every banner — including a red `tone="error"` one; opt into `role="alert"`
 *  (assertive, interrupts the user) only when the message is genuinely urgent.
 *  The banners here are siblings in a plain grid, so no banner's live region is
 *  nested inside another's. */
export const BannerLiveRegions: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
      {/* Deliberately urgent: an assertive alert that should interrupt. */}
      <Banner
        tone="error"
        role="alert"
        title="connection lost"
        action={<Button size="sm">Reconnect</Button>}
      >
        Lost the gateway mid-run — unsaved work will be dropped in 30s. (role=alert)
      </Banner>
      {/* Same red tone, but NOT urgent → the polite default stays role=status. */}
      <Banner tone="error" title="gateway down" action={<Button size="sm">Retry</Button>}>
        The model gateway returned 503 — recall degraded to keyword-only. (default role=status)
      </Banner>
      {/* A quiet, stale-data notice — informational, so it keeps role=status too. */}
      <Banner tone="warning" title="stale data">
        Showing a cached fleet snapshot from 4m ago. (default role=status)
      </Banner>
    </div>
  ),
};

// ── Type-level guard: Banner.role is a closed union ────────────────────────────
// Visual tone must never widen into an arbitrary live-region role, so `role`
// accepts only "status" | "alert". This asserts the compiler REJECTS anything
// else: if the prop ever widens (e.g. to `string` or to accept "assertive"),
// the @ts-expect-error below becomes unused and `tsc --noEmit` (the typecheck
// gate) fails. Not exported → Storybook ignores it; it exists purely for tsc.
// @ts-expect-error — "assertive" is not an assignable Banner role
const _bannerRejectsUnsupportedRole = <Banner role="assertive" title="unsupported" />;

export const Rule: Story = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <p>Above the rule.</p>
      <Divider />
      <p>Below the rule.</p>
    </div>
  ),
};

export const KbdAndLink: Story = {
  render: () => (
    <p style={{ maxWidth: 560, lineHeight: 1.7 }}>
      Run <Kbd>pnpm seed</Kbd> to upsert the specs, then open the{" "}
      <TextLink href="#">admin</TextLink> — or read the{" "}
      <TextLink href="#" external>
        ADR
      </TextLink>{" "}
      for the rationale.
    </p>
  ),
};

// ── Chip: inline reference chip (icon · label · meta) ──────────────────────────
const label = (t: string) => (
  <div style={{ fontFamily: "var(--pl-font-mono)", fontSize: 11, color: "var(--pl-color-fg-muted)", marginBottom: 8 }}>{t}</div>
);

/** The three elements, chosen by behaviour: inert span, button, link. */
export const Chips: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 20, maxWidth: 640 }}>
      <div>
        {label("inert (span) — a reference with no activation")}
        <Chip icon={<FileIcon />} label="onboarding-brief.md" meta="draft" />
      </div>
      <div>
        {label("button — activation runs an in-app action (opens a panel, focuses the object)")}
        <Chip icon={<FileIcon />} label="artifact-1790550489679" meta="v3" onClick={() => alert("open artifact")} />
      </div>
      <div>
        {label("link — activation navigates (renders an <a>, label underlines on hover)")}
        <Chip icon={<FileIcon />} label="ADR 0026 — plugin console views" href="#" />
      </div>
    </div>
  ),
};

/** Mono label + block mode with a note — the CodeRefChip re-expression. */
export const ChipMonoAndBlock: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 20, maxWidth: 640 }}>
      <div>
        {label("mono label — a code / identifier reference")}
        <Chip icon={<CodeIcon />} label="src/primitives.tsx" meta="L238" mono href="#" />
      </div>
      <div>
        {label("block + note — CodeRefChip: the reference plus a wrapped note")}
        <Chip
          icon={<CodeIcon />}
          label="src/CodeRefChip.tsx"
          meta="L31–47"
          mono
          block
          note="Hand-rolled copy replaced by this primitive — icon · path · line range, with the snippet reason underneath."
          onClick={() => alert("open code ref")}
        />
      </div>
    </div>
  ),
};

/** A tone carries a visible status word, and dismiss is a SIBLING Button — never
 *  nested inside the chip. The ScheduledChip re-expression. */
export const ChipStatusWithDismiss: Story = {
  render: () => {
    function Demo() {
      const [jobs, setJobs] = useState<Array<{ id: string; label: string; tone: "success" | "warning" | "error" | "info"; status: string; meta: string }>>([
        { id: "a", label: "nightly-corpus-sync", tone: "success", status: "ok", meta: "02:00" },
        { id: "b", label: "voice-benchmark", tone: "warning", status: "queued", meta: "09:00" },
        { id: "c", label: "backup", tone: "error", status: "failed", meta: "yesterday" },
      ]);
      return (
        <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
          {label("tone + status, with a sibling dismiss control")}
          {jobs.map((j) => (
            <div key={j.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Chip icon={<ClockIcon />} label={j.label} tone={j.tone} status={j.status} meta={j.meta} onClick={() => alert(`open ${j.label}`)} />
              <Button icon size="xs" aria-label={`Dismiss ${j.label}`} onClick={() => setJobs((xs) => xs.filter((x) => x.id !== j.id))}>
                <DismissIcon />
              </Button>
            </div>
          ))}
          {label("tone survives on every element — a toned LINK keeps its border at rest and on hover")}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Chip icon={<ClockIcon />} label="deploy-2f9a" tone="error" status="failed" meta="log" href="#" />
            <Chip icon={<ClockIcon />} label="deploy-c17d" tone="success" status="ok" meta="log" href="#" />
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** ArtifactRefChip re-expression — label + meta `v3 · react`. */
export const ChipArtifact: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <Chip icon={<FileIcon />} label="hero-section" meta="v3 · react" onClick={() => alert("open artifact")} />
      <Chip icon={<FileIcon />} label="pricing-table" meta="v1 · html" onClick={() => alert("open artifact")} />
    </div>
  ),
};

/** Keyboard-focus demo — tab through; interactive chips take the same focus ring
 *  as Button (the inert span is skipped). */
export const ChipFocus: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", maxWidth: 640 }}>
      {label("Tab through these — the span is inert and skipped; button + link focus like a Button")}
      <Chip icon={<FileIcon />} label="inert (skipped)" meta="span" />
      <Chip icon={<FileIcon />} label="focusable button" onClick={() => {}} />
      <Chip icon={<FileIcon />} label="focusable link" href="#" />
      <Button size="sm">plain Button (compare the ring)</Button>
    </div>
  ),
};

/** Which one? Chip vs the neighbouring token primitives, plus the two "don't"s. */
export const WhichChip: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 20, maxWidth: 720 }}>
      <table style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
        <thead>
          <tr style={{ textAlign: "left", color: "var(--pl-color-fg-muted)" }}>
            <th style={{ padding: "6px 12px 6px 0" }}>Primitive</th>
            <th style={{ padding: "6px 12px" }}>Example</th>
            <th style={{ padding: "6px 0" }}>Use it when…</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ borderTop: "1px solid var(--pl-color-border)" }}>
            <td style={{ padding: "10px 12px 10px 0", fontFamily: "var(--pl-font-mono)" }}>Chip</td>
            <td style={{ padding: "10px 12px" }}>
              <Chip icon={<FileIcon />} label="artifact-42" meta="v3" onClick={() => {}} />
            </td>
            <td style={{ padding: "10px 0" }}>…it references an object and activating it opens / navigates that object.</td>
          </tr>
          <tr style={{ borderTop: "1px solid var(--pl-color-border)" }}>
            <td style={{ padding: "10px 12px 10px 0", fontFamily: "var(--pl-font-mono)" }}>Tag</td>
            <td style={{ padding: "10px 12px" }}>
              <Tag onRemove={() => {}}>streaming</Tag>
            </td>
            <td style={{ padding: "10px 0" }}>…it is a label you apply or remove (has an <code>onRemove</code>).</td>
          </tr>
          <tr style={{ borderTop: "1px solid var(--pl-color-border)" }}>
            <td style={{ padding: "10px 12px 10px 0", fontFamily: "var(--pl-font-mono)" }}>Badge</td>
            <td style={{ padding: "10px 12px" }}>
              <Badge status="success">shipped</Badge>
            </td>
            <td style={{ padding: "10px 0" }}>…it is status, not a reference.</td>
          </tr>
          <tr style={{ borderTop: "1px solid var(--pl-color-border)" }}>
            <td style={{ padding: "10px 12px 10px 0", fontFamily: "var(--pl-font-mono)" }}>Count</td>
            <td style={{ padding: "10px 12px" }}>
              <Count>12</Count>
            </td>
            <td style={{ padding: "10px 0" }}>…it is a number.</td>
          </tr>
        </tbody>
      </table>
      <Callout tone="warning" title="don't">
        Don't nest an interactive chip inside an already-clickable row — two nested activation targets is a broken hit area
        and confuses assistive tech. Put the chip in an inert row, or make the row the only control.
      </Callout>
      <Callout tone="info" title="not for prose">
        A chip is ~25.6px tall — too big to sit inline in dense body text. For an inline code / key token in a sentence, use
        <Kbd>Kbd</Kbd> or a <code>&lt;code&gt;</code>, not a Chip.
      </Callout>
    </div>
  ),
};
