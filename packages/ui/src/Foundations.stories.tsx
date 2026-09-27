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
            <span style={{ fontSize: `var(--pl-font-size-${step})` }}>
              We build systems that build themselves.
            </span>
          </div>
        ))}
      </section>
    </div>
  ),
};

export const Geometry: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-end", color: "var(--pl-color-fg-muted)", fontFamily: "var(--pl-font-mono)", fontSize: 11 }}>
      {["1", "2", "3", "4", "6", "8", "12"].map((s) => (
        <div key={s} style={{ textAlign: "center" }}>
          <div style={{ width: `var(--pl-space-${s})`, height: `var(--pl-space-${s})`, background: "var(--pl-color-brand-lavender)", borderRadius: "var(--pl-radius)" }} />
          <div style={{ marginTop: 6 }}>space-{s}</div>
        </div>
      ))}
    </div>
  ),
};
