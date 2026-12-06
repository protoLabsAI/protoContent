import type { Meta, StoryObj } from "@storybook/react";

const meta: Meta = { title: "Foundations" };
export default meta;
type Story = StoryObj;

const COLORS: Array<[string, string]> = [
  ["Lavender light", "--pl-color-brand-lavender-light"],
  ["Brand lavender", "--pl-color-brand-lavender"],
  ["Lavender deep", "--pl-color-brand-lavender-deep"],
  ["Indigo bright", "--pl-color-brand-indigo-bright"],
  ["Indigo", "--pl-color-brand-indigo"],
  ["Indigo deep", "--pl-color-brand-indigo-deep"],
  ["Accent", "--pl-color-accent"],
  ["Accent hover", "--pl-color-accent-hover"],
  ["Accent fg", "--pl-color-accent-fg"],
  ["Focus ring", "--pl-color-focus"],
  ["Ground", "--pl-color-bg"],
  ["Raised", "--pl-color-bg-raised"],
  ["Subtle", "--pl-color-bg-subtle"],
  ["Hover", "--pl-color-bg-hover"],
  ["Inset", "--pl-color-bg-inset"],
  ["Foreground", "--pl-color-fg"],
  ["Muted", "--pl-color-fg-muted"],
  ["Subtle text", "--pl-color-fg-subtle"],
  ["On accent", "--pl-color-fg-on-accent"],
  ["Border", "--pl-color-border"],
  ["Border strong", "--pl-color-border-strong"],
  ["Success", "--pl-color-status-success"],
  ["Warning", "--pl-color-status-warning"],
  ["Warning text", "--pl-color-status-warning-fg"],
  ["Error", "--pl-color-status-error"],
  ["Info", "--pl-color-status-info"],
];

export const Colors: Story = {
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
      {COLORS.map(([label, v]) => (
        <div key={v} style={{ fontFamily: "var(--pl-font-mono)", fontSize: 11, color: "var(--pl-color-fg-muted)" }}>
          <div style={{ height: 56, borderRadius: "var(--pl-radius)", border: "1px solid var(--pl-color-border)", background: `var(${v})` }} />
          <div style={{ marginTop: 6, color: "var(--pl-color-fg)" }}>{label}</div>
          <div>{v}</div>
        </div>
      ))}
      <div
        style={{ gridColumn: "1 / -1", height: 56, borderRadius: "var(--pl-radius)", background: "var(--pl-gradient-brand)" }}
        title="--pl-gradient-brand"
      />
    </div>
  ),
};

// Theme-invariant type scale — one entry per --pl-font-size-<step> (see
// @protolabsai/design tokens.font.size). Rendered below at var() sizes; the label
// carries the var name + px value. Keep in step order (smallest → largest).
const TYPE_SCALE: Array<[string, string]> = [
  ["3xs", "10px"],
  ["2xs", "11px"],
  ["xs", "12px"],
  ["sm", "13px"],
  ["base", "14px"],
  ["lg", "16px"],
  ["xl", "18px"],
  ["display", "28px"],
];

export const Typography: Story = {
  render: () => (
    <div style={{ color: "var(--pl-color-fg)", display: "grid", gap: 12 }}>
      <h1 style={{ fontSize: "2.5rem", fontWeight: 500, letterSpacing: "-0.025em", margin: 0 }}>
        We build systems that build themselves.
      </h1>
      <p style={{ color: "var(--pl-color-fg-muted)", maxWidth: "60ch", margin: 0 }}>
        An indie studio running experiments in the open — and sharing the patterns that build them.
      </p>
      <p style={{ fontFamily: "var(--pl-font-mono)", fontSize: 13, margin: 0 }}>
        Geist Mono — code, metrics, eyebrows. Base size 14px, tools-grade density.
      </p>

      <section style={{ display: "grid", gap: "var(--pl-space-3)", marginTop: "var(--pl-space-4)" }}>
        <div style={{ fontFamily: "var(--pl-font-mono)", fontSize: "var(--pl-font-size-2xs)", color: "var(--pl-color-fg-subtle)" }}>
          Type scale — var(--pl-font-size-*)
        </div>
        {TYPE_SCALE.map(([step, px]) => (
          <div key={step} style={{ display: "flex", alignItems: "baseline", gap: "var(--pl-space-4)" }}>
            <code style={{ fontFamily: "var(--pl-font-mono)", fontSize: "var(--pl-font-size-2xs)", color: "var(--pl-color-fg-muted)", minWidth: "20ch" }}>
              --pl-font-size-{step} · {px}
            </code>
            <span style={{ fontSize: `var(--pl-font-size-${step})`, fontFamily: step === "display" ? "var(--pl-font-mono)" : undefined }}>
              {step === "display" ? "482 913" : "We build systems that build themselves."}
            </span>
            {step === "display" && (
              <span style={{ fontSize: "var(--pl-font-size-xs)", color: "var(--pl-color-fg-muted)" }}>
                Single-value readouts only (pairing codes, big metrics). Never body text or headings. Pair with <code>--pl-font-mono</code> for codes.
              </span>
            )}
          </div>
        ))}
      </section>
    </div>
  ),
};

// Spacing ladder — one entry per --pl-space-<step> (see @protolabsai/design
// tokens.space). Integer backbone (1=4px … 12=48px) plus the three half-steps
// (0_5=2px, 1_5=6px, 2_5=10px). Rendered as a square at var() size; the label
// carries the var name + px value. Keep in ascending-px order.
const SPACE_SCALE: Array<[string, string]> = [
  ["0_5", "2px"],
  ["1", "4px"],
  ["1_5", "6px"],
  ["2", "8px"],
  ["2_5", "10px"],
  ["3", "12px"],
  ["4", "16px"],
  ["5", "20px"],
  ["6", "24px"],
  ["8", "32px"],
  ["12", "48px"],
];

// Radius scale — one swatch per --pl-radius* token (see tokens.radius*). Labeled
// with its px value and its use; xl is flagged large-overlays-only, pill is 999px
// (never on rectangles). Order: base → md → lg → xl → pill.
const RADIUS_SCALE: Array<[string, string, string]> = [
  ["--pl-radius", "4px", "controls, inputs, chips"],
  ["--pl-radius-md", "6px", "cards, panels"],
  ["--pl-radius-lg", "8px", "dialogs, drawers, popovers"],
  ["--pl-radius-xl", "12px", "large overlays only"],
  ["--pl-radius-pill", "999px", "badges, avatars, pills"],
];

export const Geometry: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--pl-space-8)", color: "var(--pl-color-fg-muted)", fontFamily: "var(--pl-font-mono)", fontSize: "var(--pl-font-size-2xs)" }}>
      <section data-scale="spacing" style={{ display: "grid", gap: "var(--pl-space-3)" }}>
        <div style={{ color: "var(--pl-color-fg-subtle)" }}>Spacing — var(--pl-space-*)</div>
        <div style={{ display: "flex", gap: "var(--pl-space-4)", alignItems: "flex-end", flexWrap: "wrap" }}>
          {SPACE_SCALE.map(([step, px]) => (
            <div key={step} style={{ textAlign: "center" }}>
              <div style={{ width: `var(--pl-space-${step})`, height: `var(--pl-space-${step})`, background: "var(--pl-color-brand-lavender)", borderRadius: "var(--pl-radius)" }} />
              <div style={{ marginTop: "var(--pl-space-1_5)" }}>--pl-space-{step} · {px}</div>
            </div>
          ))}
        </div>
      </section>

      <section data-scale="radius" style={{ display: "grid", gap: "var(--pl-space-3)" }}>
        <div style={{ color: "var(--pl-color-fg-subtle)" }}>Radius — var(--pl-radius*)</div>
        <div style={{ display: "flex", gap: "var(--pl-space-4)", alignItems: "flex-end", flexWrap: "wrap" }}>
          {RADIUS_SCALE.map(([v, px, use]) => (
            <div key={v} style={{ textAlign: "center" }}>
              <div
                style={{
                  width: "var(--pl-space-12)",
                  height: "var(--pl-space-12)",
                  background: "var(--pl-color-bg-raised)",
                  borderWidth: "var(--pl-border-width)",
                  borderStyle: "solid",
                  borderColor: "var(--pl-color-border-strong)",
                  borderRadius: `var(${v})`,
                }}
              />
              <div style={{ marginTop: "var(--pl-space-1_5)", color: "var(--pl-color-fg)" }}>{v} · {px}</div>
              <div>{use}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  ),
};
