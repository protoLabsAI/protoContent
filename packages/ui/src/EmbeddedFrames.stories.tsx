import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties, ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { themeTokenSnapshot, snapshotToCss } from "@protolabsai/design/embed";
import { baseFor, type ThemeMode } from "./themes/base";
// The DS element defaults, as raw text, inlined into the sandboxed frame's srcdoc. A real embed
// (an artifact iframe) does the same: `import "@protolabsai/ui-css/styles/embed.css"` for its own
// document, or ship the text across when the frame is cross-origin / CSP-locked.
import embedCss from "@protolabsai/ui-css/styles/embed.css?raw";

// A sandboxed frame (an artifact iframe, a plugin frame) can't read the host stylesheet, so the
// console hands it the live theme two ways at once: the host's `--pl-*` snapshot
// (themeTokenSnapshot + snapshotToCss, from @protolabsai/design/embed) redeclared on the frame's
// :root, and embed.css — zero-specificity element defaults — so even PLAIN markup looks like the
// console. These stories preview that handoff: the sandboxed frame on the left, and the same form
// built with DS classes on the right, so the two can be compared in either theme.
const meta: Meta = { title: "Foundations/Embedded frames" };
export default meta;
type Story = StoryObj;

// Plain, UNSTYLED markup — no classes. Everything it looks like comes from the snapshot + embed.css
// (and the small author layout block below, which outscores embed.css's :where() defaults — the
// proof that an author rule always wins).
const PLAIN_MARKUP = [
  "<form>",
  '  <label for="name">Name</label>',
  '  <input id="name" type="text" value="Ada Lovelace" />',
  '  <label for="role">Role</label>',
  '  <select id="role"><option>Engineer</option><option>Researcher</option><option>Operator</option></select>',
  '  <label for="bio">Bio</label>',
  '  <textarea id="bio" rows="3">Plain markup, themed only by the host snapshot + embed.css.</textarea>',
  '  <div class="row"><button type="button">Save</button><a href="#">A themed link</a></div>',
  "  <table>",
  "    <thead><tr><th>Token</th><th>Drives</th></tr></thead>",
  "    <tbody>",
  "      <tr><td>--pl-color-bg-inset</td><td>field background</td></tr>",
  "      <tr><td>--pl-color-accent</td><td>link &amp; focus ring</td></tr>",
  "    </tbody>",
  "  </table>",
  "</form>",
].join("\n");

// A touch of author layout, all from --pl-* tokens the snapshot carries. Element selectors
// (specificity 0,0,1) deliberately outscore embed.css's :where() rules (0,0,0).
const LAYOUT_CSS =
  "body{margin:0;padding:var(--pl-space-4)}" +
  "form{display:grid;gap:var(--pl-space-3);max-width:360px}" +
  "label{font-size:var(--pl-font-size-xs);color:var(--pl-color-fg-muted)}" +
  ".row{display:flex;gap:var(--pl-space-3);align-items:center}" +
  "table{width:100%;font-size:var(--pl-font-size-sm)}";

// Assemble the frame document: the host theme snapshot first (redeclares --pl-* + color-scheme on
// :root), then embed.css, then the author layout, then the plain body. The frame is fully
// sandboxed (allow-scripts only, no same-origin) — exactly the posture of the artifact shell.
function buildSrcDoc(themeCss: string): string {
  return [
    "<!doctype html>",
    '<html><head><meta charset="utf-8" />',
    `<style>${themeCss}</style>`,
    `<style>${embedCss}</style>`,
    `<style>${LAYOUT_CSS}</style>`,
    "</head><body>",
    PLAIN_MARKUP,
    "</body></html>",
  ].join("");
}

function Caption({ children }: { children: ReactNode }) {
  return (
    <p style={{ margin: "0 0 var(--pl-space-2)", fontSize: "var(--pl-font-size-xs)", color: "var(--pl-color-fg-muted)" }}>
      {children}
    </p>
  );
}

// The same form as PLAIN_MARKUP, built with the DS `.pl-*` classes from @protolabsai/ui-css — the
// reference the frame is meant to match.
function DsForm() {
  return (
    <form style={{ display: "grid", gap: "var(--pl-space-3)", maxWidth: 360 }}>
      <div className="pl-field">
        <label className="pl-field__label" htmlFor="ds-name">Name</label>
        <input className="pl-input" id="ds-name" type="text" defaultValue="Ada Lovelace" />
      </div>
      <div className="pl-field">
        <label className="pl-field__label" htmlFor="ds-role">Role</label>
        <select className="pl-input" id="ds-role" defaultValue="Engineer">
          <option>Engineer</option>
          <option>Researcher</option>
          <option>Operator</option>
        </select>
      </div>
      <div className="pl-field">
        <label className="pl-field__label" htmlFor="ds-bio">Bio</label>
        <textarea className="pl-input pl-textarea" id="ds-bio" rows={3} defaultValue="Built with .pl-* classes from @protolabsai/ui-css." />
      </div>
      <div style={{ display: "flex", gap: "var(--pl-space-3)", alignItems: "center" }}>
        <button type="button" className="pl-btn pl-btn--primary">Save</button>
        <a className="pl-link" href="#">A themed link</a>
      </div>
      <table className="pl-table" style={{ width: "100%", fontSize: "var(--pl-font-size-sm)" }}>
        <thead>
          <tr>
            <th>Token</th>
            <th>Drives</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>--pl-color-bg-inset</td>
            <td>field background</td>
          </tr>
          <tr>
            <td>--pl-color-accent</td>
            <td>link &amp; focus ring</td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}

// One mode: a themed wrapper (data-theme + the mode's --pl-* vars + a matching color-scheme so the
// snapshot reads the right scheme regardless of the toolbar), the sandboxed frame beside the DS
// form. `themeKey` is the Storybook toolbar theme — folded into the effect deps so the snapshot is
// re-read when the toolbar theme changes, not only when `mode` does.
function Comparison({ mode, themeKey }: { mode: ThemeMode; themeKey: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [srcDoc, setSrcDoc] = useState("");

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setSrcDoc(buildSrcDoc(snapshotToCss(themeTokenSnapshot(host))));
  }, [mode, themeKey]);

  const vars = baseFor(mode) as unknown as CSSProperties;
  return (
    <div
      ref={hostRef}
      data-theme={mode}
      style={{
        ...vars,
        colorScheme: mode,
        flex: "1 1 680px",
        display: "flex",
        flexWrap: "wrap",
        gap: "var(--pl-space-4)",
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg)",
        color: "var(--pl-color-fg)",
        border: "var(--pl-border-width) solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-lg)",
      }}
    >
      <section style={{ flex: "1 1 320px", minWidth: 300 }}>
        <Caption>
          Sandboxed frame — <strong style={{ color: "var(--pl-color-fg)" }}>plain</strong> markup, themed by the
          snapshot + embed.css
        </Caption>
        <iframe
          title={`Embedded frame (${mode})`}
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          style={{
            width: "100%",
            height: 480,
            border: "var(--pl-border-width) solid var(--pl-color-border)",
            borderRadius: "var(--pl-radius)",
            background: "var(--pl-color-bg-inset)",
          }}
        />
      </section>
      <section style={{ flex: "1 1 320px", minWidth: 300 }}>
        <Caption>Host — the same form with DS classes</Caption>
        <DsForm />
      </section>
    </div>
  );
}

const toolbarTheme = (ctx: { globals?: { theme?: unknown } }) => String(ctx.globals?.theme ?? "dark");

// ── Dark ────────────────────────────────────────────────────────────────────────
export const Dark: Story = {
  render: (_args, ctx) => <Comparison mode="dark" themeKey={toolbarTheme(ctx)} />,
};

// ── Light ───────────────────────────────────────────────────────────────────────
export const Light: Story = {
  render: (_args, ctx) => <Comparison mode="light" themeKey={toolbarTheme(ctx)} />,
};

// ── DarkAndLight (both at once, each in its own data-theme wrapper) ───────────────
export const DarkAndLight: Story = {
  render: (_args, ctx) => {
    const themeKey = toolbarTheme(ctx);
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--pl-space-4)" }}>
        <Comparison mode="dark" themeKey={themeKey} />
        <Comparison mode="light" themeKey={themeKey} />
      </div>
    );
  },
};
