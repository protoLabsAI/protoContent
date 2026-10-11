import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties, ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { themeTokenSnapshot, snapshotToCss } from "@protolabsai/design/embed";
import { InlineFrameCard, type InlineFrameCardState } from "./ai";
import { Button } from "./primitives";
import { baseFor, type ThemeMode } from "./themes/base";
// The DS element defaults, inlined into the sandboxed frame's srcdoc — exactly how a real
// artifact iframe is themed (#577): the host's live `--pl-*` snapshot redeclared on the
// frame's :root, plus embed.css's zero-specificity element defaults, so even plain markup
// looks like the console. The InlineFrameCard just hosts that frame; it owns the chrome.
import embedCss from "@protolabsai/ui-css/styles/embed.css?raw";

const meta: Meta = { title: "Components/AI/InlineFrameCard" };
export default meta;
type Story = StoryObj;

// A decorative sparkle, matching the artifact-ref glyph in protoAgent. Always aria-hidden
// (the card renders it inside an aria-hidden wrapper).
const SPARK = (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2.5l1.3 3.2L12.5 7l-3.2 1.3L8 11.5 6.7 8.3 3.5 7l3.2-1.3z" />
  </svg>
);

// A small artifact document — PLAIN markup, themed only by the host snapshot + embed.css.
const SAMPLE_MARKUP = [
  "<main>",
  "  <h2>Q3 revenue</h2>",
  "  <p>Themed by the host snapshot + embed.css — plain markup, no classes.</p>",
  "  <table>",
  "    <thead><tr><th>Region</th><th>Revenue</th></tr></thead>",
  "    <tbody>",
  "      <tr><td>NA</td><td>$4.2M</td></tr>",
  "      <tr><td>EMEA</td><td>$3.1M</td></tr>",
  "      <tr><td>APAC</td><td>$2.7M</td></tr>",
  "    </tbody>",
  "  </table>",
  '  <button type="button">Export CSV</button>',
  "</main>",
].join("\n");

// A touch of author layout, all from --pl-* tokens the snapshot carries.
const LAYOUT_CSS =
  "body{margin:0;padding:var(--pl-space-4)}" +
  "main{display:grid;gap:var(--pl-space-3);font-family:var(--pl-font-sans)}" +
  "h2{margin:0;font-size:var(--pl-font-size-lg)}" +
  "p{margin:0;color:var(--pl-color-fg-muted);font-size:var(--pl-font-size-sm)}" +
  "table{width:100%;border-collapse:collapse;font-size:var(--pl-font-size-sm)}" +
  "th,td{text-align:left;padding:var(--pl-space-1) var(--pl-space-2)}";

// Assemble the sandboxed frame document: the host theme snapshot first (redeclares --pl-* +
// color-scheme on :root), then embed.css, then the author layout, then the body.
function buildSrcDoc(themeCss: string): string {
  return [
    "<!doctype html>",
    '<html><head><meta charset="utf-8" />',
    `<style>${themeCss}</style>`,
    `<style>${embedCss}</style>`,
    `<style>${LAYOUT_CSS}</style>`,
    "</head><body>",
    SAMPLE_MARKUP,
    "</body></html>",
  ].join("");
}

// The themed artifact <iframe> — the InlineFrameCard's `children`. Fills the card body box.
function themedFrame(srcDoc: string): ReactNode {
  return (
    <iframe
      title="Q3 revenue dashboard"
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      style={{ width: "100%", height: "100%", border: 0, display: "block" }}
    />
  );
}

// A themed host stage: scopes the mode's --pl-* vars onto its own subtree (so both themes can
// be shown regardless of the toolbar), reads the live snapshot from that subtree, and hands the
// built srcDoc to its render child. `themeKey` folds the toolbar theme into the effect deps so
// the snapshot re-reads when the toolbar theme changes too.
function CardStage({
  mode = "dark",
  themeKey = "",
  children,
}: {
  mode?: ThemeMode;
  themeKey?: string;
  children: (srcDoc: string) => ReactNode;
}) {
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
        maxWidth: 560,
        display: "flex",
        flexDirection: "column",
        gap: "var(--pl-space-3)",
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg)",
        color: "var(--pl-color-fg)",
        border: "var(--pl-border-width) solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-lg)",
      }}
    >
      {children(srcDoc)}
    </div>
  );
}

const toolbarTheme = (ctx: { globals?: { theme?: unknown } }) => String(ctx.globals?.theme ?? "dark");

// ── Live ───────────────────────────────────────────────────────────────────────
export const Live: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {(srcDoc) => (
        <InlineFrameCard title="Q3 revenue dashboard" version={5} icon={SPARK} height={260} onOpen={() => {}}>
          {themedFrame(srcDoc)}
        </InlineFrameCard>
      )}
    </CardStage>
  ),
};

// ── Loading (skeleton over the live frame, still mounted beneath) ────────────────
export const Loading: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {(srcDoc) => (
        <InlineFrameCard title="Q3 revenue dashboard" version={5} icon={SPARK} state="loading" height={260} onOpen={() => {}}>
          {themedFrame(srcDoc)}
        </InlineFrameCard>
      )}
    </CardStage>
  ),
};

// ── Building (#574 folded in: the streaming placeholder is a state) ──────────────
export const Building: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {() => (
        <InlineFrameCard
          title="Q3 revenue dashboard"
          icon={SPARK}
          state="building"
          height={260}
          status="Rendering chart…"
          progress={0.6}
        />
      )}
    </CardStage>
  ),
};

// ── Resume (evicted past the live-frame cap — the whole body is the button) ──────
export const Resume: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {() => (
        <InlineFrameCard
          title="Q3 revenue dashboard"
          version={5}
          icon={SPARK}
          state="resume"
          height={260}
          onOpen={() => {}}
          onResume={() => {}}
        />
      )}
    </CardStage>
  ),
};

// ── Superseded (compact chip, not the card) ──────────────────────────────────────
export const Superseded: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {() => <InlineFrameCard title="Q3 revenue dashboard" icon={SPARK} state="superseded" version={2} supersededBy={6} />}
    </CardStage>
  ),
};

// ── Unavailable (inert chip — no button, no link) ────────────────────────────────
export const Unavailable: Story = {
  render: (_args, ctx) => (
    <CardStage themeKey={toolbarTheme(ctx)}>
      {() => <InlineFrameCard title="Q3 revenue dashboard" icon={SPARK} state="unavailable" version={5} />}
    </CardStage>
  ),
};

// ── StateCycler (cycle every state; the outer box height proves no jump) ─────────
/** Cycle through every state while reading out the card's rendered outer-box height. The four
 *  CARD states (live / loading / building / resume) hold the SAME height — switching between
 *  them never reflows the transcript. The two chips (superseded / unavailable) are intentionally
 *  compact, so their height differs. */
const CYCLE: InlineFrameCardState[] = ["live", "loading", "building", "resume", "superseded", "unavailable"];

export const StateCycler: Story = {
  render: (_args, ctx) => {
    function Demo() {
      const [i, setI] = useState(0);
      const state = CYCLE[i % CYCLE.length];
      const boxRef = useRef<HTMLDivElement>(null);
      const [boxH, setBoxH] = useState<number | null>(null);
      useLayoutEffect(() => {
        const el = boxRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(() => setBoxH(Math.round(el.getBoundingClientRect().height)));
        ro.observe(el);
        return () => ro.disconnect();
      }, []);
      const isCard = state !== "superseded" && state !== "unavailable";
      return (
        <CardStage themeKey={toolbarTheme(ctx)}>
          {(srcDoc) => (
            <>
              <div style={{ display: "flex", gap: "var(--pl-space-2)", alignItems: "center", flexWrap: "wrap" }}>
                <Button size="sm" onClick={() => setI((n) => n + 1)}>
                  Next state
                </Button>
                <span style={{ fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
                  state: <strong style={{ color: "var(--pl-color-fg)" }}>{state}</strong>
                  {" · "}outer box:{" "}
                  <strong style={{ color: "var(--pl-color-fg)" }}>{boxH != null ? `${boxH}px` : "—"}</strong>
                  {isCard ? " (card states match)" : " (compact chip)"}
                </span>
              </div>
              <div ref={boxRef} style={{ display: "inline-flex", flexDirection: "column" }}>
                <InlineFrameCard
                  title="Q3 revenue dashboard"
                  version={5}
                  icon={SPARK}
                  state={state}
                  height={260}
                  supersededBy={6}
                  status="Rendering chart…"
                  progress={0.6}
                  onOpen={() => {}}
                  onResume={() => {}}
                >
                  {themedFrame(srcDoc)}
                </InlineFrameCard>
              </div>
            </>
          )}
        </CardStage>
      );
    }
    return <Demo />;
  },
};

// ── DarkAndLight (both themes at once, each in its own scoped subtree) ────────────
function ThemeColumn({ mode, themeKey }: { mode: ThemeMode; themeKey: string }) {
  return (
    <CardStage mode={mode} themeKey={themeKey}>
      {(srcDoc) => (
        <>
          <span style={{ fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>{mode}</span>
          <InlineFrameCard title="Q3 revenue dashboard" version={5} icon={SPARK} height={220} onOpen={() => {}}>
            {themedFrame(srcDoc)}
          </InlineFrameCard>
          <InlineFrameCard title="Q3 revenue dashboard" icon={SPARK} state="building" height={160} status="Rendering chart…" progress={0.45} />
          <InlineFrameCard title="Q3 revenue dashboard" icon={SPARK} state="superseded" version={2} supersededBy={6} />
        </>
      )}
    </CardStage>
  );
}

export const DarkAndLight: Story = {
  render: (_args, ctx) => {
    const themeKey = toolbarTheme(ctx);
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--pl-space-4)" }}>
        <ThemeColumn mode="light" themeKey={themeKey} />
        <ThemeColumn mode="dark" themeKey={themeKey} />
      </div>
    );
  },
};
