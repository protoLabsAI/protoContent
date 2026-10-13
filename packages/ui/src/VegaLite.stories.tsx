import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import vegaEmbed, { type VisualizationSpec } from "vega-embed";
import type { Config } from "vega-embed";
import type { Loader, View } from "vega";
import type { TopLevelSpec } from "vega-lite";
import { vegaTheme, vegaTooltipTheme } from "@protolabsai/design/vega";
import { baseFor } from "./themes/base";
import { SPECS, TOOLTIP_SPEC, type VegaSpecEntry } from "./vega-specs";

// Charts render inline in chat as Vega-Lite specs, themed from the console's `--pl-*`
// tokens (ADR 0116 D5 / ADR 0118). These stories preview that theme — `vegaTheme` from
// `@protolabsai/design/vega` — on minimal specs, in both grounds at once.
const meta: Meta = { title: "Charts/Vega-Lite" };
export default meta;
type Story = StoryObj;

type Mode = "dark" | "light";

// A loader that REJECTS every load. Charts draw from inline data only — no network, no
// file, no image fetch ever leaves the sandbox. Same posture as the artifact shell.
const rejectLoad = () => Promise.reject(new Error("Vega external loads are disabled in Storybook"));
const REJECTING_LOADER = {
  load: rejectLoad,
  sanitize: rejectLoad,
  http: rejectLoad,
  file: rejectLoad,
} as unknown as Loader;

// The shared chart helper. Mirrors the protoAgent artifact shell's embed options
// exactly: vega-lite mode, SVG renderer, actions off, AST on, the DS theme `config` for
// this `mode`, and a tooltip skinned dark/light from the same ground. The view is
// finalized on unmount so repeated story renders don't leak Vega dataflows.
function VegaChart({ spec, mode }: { spec: TopLevelSpec; mode: Mode }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let view: View | undefined;
    let disposed = false;
    vegaEmbed(el, spec as VisualizationSpec, {
      mode: "vega-lite",
      renderer: "svg",
      actions: false,
      ast: true,
      config: vegaTheme({}, { mode }) as unknown as Config,
      tooltip: { theme: vegaTooltipTheme(baseFor(mode)) },
      loader: REJECTING_LOADER,
    })
      .then((result) => {
        if (disposed) result.view.finalize();
        else view = result.view;
      })
      .catch(() => {
        // Inline-data specs never load, so this only fires if an embed races a dispose.
      });
    return () => {
      disposed = true;
      if (view) view.finalize();
    };
  }, [spec, mode]);

  // `data-theme` + the scoped `--pl-*` vars make the ground match the chart: the chart
  // is painted from `vegaTheme({}, { mode })`, the frame from the same mode's tokens.
  const vars = baseFor(mode) as unknown as CSSProperties;
  return (
    <figure
      data-theme={mode}
      style={{
        ...vars,
        margin: 0,
        flex: "0 1 auto",
        maxWidth: "100%",
        minWidth: 0,
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg)",
        color: "var(--pl-color-fg)",
        border: "var(--pl-border-width) solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-lg)",
      }}
    >
      <figcaption
        style={{ marginBottom: "var(--pl-space-2)", fontSize: "var(--pl-font-size-xs)", color: "var(--pl-color-fg-muted)" }}
      >
        {mode}
      </figcaption>
      <div ref={hostRef} style={{ overflowX: "auto", maxWidth: "100%" }} />
    </figure>
  );
}

// The same spec, dark | light, side by side — so the ground always matches the chart.
function Pair({ spec }: { spec: TopLevelSpec }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--pl-space-3)", maxWidth: "100%", minWidth: 0 }}>
      <VegaChart spec={spec} mode="dark" />
      <VegaChart spec={spec} mode="light" />
    </div>
  );
}

const story = (entry: VegaSpecEntry): Story => ({ render: () => <Pair spec={entry.spec} /> });

// ── One story per chart kind, each dark | light ────────────────────────────────
export const Bar = story(SPECS.Bar);
export const Line = story(SPECS.Line);
export const Area = story(SPECS.Area);
export const Point = story(SPECS.Point);
export const Arc = story(SPECS.Arc);
export const HeatMap = story(SPECS.HeatMap);
export const StackedBar = story(SPECS.StackedBar);

// ── Tooltips ───────────────────────────────────────────────────────────────────
export const Tooltips: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--pl-space-3)" }}>
      <p style={{ margin: 0, fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
        Hover any bar in <strong style={{ color: "var(--pl-color-fg)" }}>each</strong> column — the tooltip is
        skinned to that column&rsquo;s theme (dark on the left, light on the right) by{" "}
        <code>vegaTooltipTheme</code>.
      </p>
      <Pair spec={TOOLTIP_SPEC.spec} />
    </div>
  ),
};

// ── Spec gallery ─────────────────────────────────────────────────────────────────
// The "do not set" guidance plus every minimal spec as JSON next to its rendered chart.
const DO_NOT_SET: ReadonlyArray<[string, string]> = [
  ["Colours", "mark colour, fill or stroke values"],
  ["Scale schemes & ranges", "scale.scheme, scale.range"],
  ["Fonts", "font, labelFont, titleFont"],
  ["Background", "a background fill"],
  ["Config", "a top-level config block"],
];

function Heading({ children }: { children: ReactNode }) {
  return (
    <h3 style={{ margin: "0 0 var(--pl-space-2)", fontSize: "var(--pl-font-size-base)", color: "var(--pl-color-fg)" }}>
      {children}
    </h3>
  );
}

function Guidance() {
  return (
    <section
      style={{
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg-subtle)",
        border: "var(--pl-border-width) solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-lg)",
      }}
    >
      <Heading>Keep specs minimal — the theme does the rest</Heading>
      <p style={{ margin: "0 0 var(--pl-space-3)", fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
        Every spec below is structure and data only. The look comes entirely from{" "}
        <code>vegaTheme()</code> at <code>@protolabsai/design/vega</code>, which is derived from the operator&rsquo;s
        live <code>--pl-*</code> tokens. A spec that hard-codes its own colours, fonts or background would fight the
        theme and read wrong in whichever mode the operator is actually in — <strong>dark or light</strong>.
      </p>
      <p style={{ margin: "0 0 var(--pl-space-2)", fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg)" }}>
        Do not set:
      </p>
      <ul style={{ margin: 0, paddingLeft: "var(--pl-space-5)", fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
        {DO_NOT_SET.map(([label, detail]) => (
          <li key={label} style={{ marginBottom: "var(--pl-space-1)" }}>
            <strong style={{ color: "var(--pl-color-fg)" }}>{label}</strong> — {detail}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SpecCard({ id, entry }: { id: string; entry: VegaSpecEntry }) {
  return (
    <section style={{ display: "flex", flexWrap: "wrap", gap: "var(--pl-space-4)", alignItems: "flex-start" }}>
      <div style={{ flex: "1 1 340px", minWidth: 320 }}>
        <Heading>
          {id} — {entry.title}
        </Heading>
        <pre
          style={{
            margin: 0,
            maxHeight: 360,
            overflow: "auto",
            padding: "var(--pl-space-3)",
            fontFamily: "var(--pl-font-mono)",
            fontSize: "var(--pl-font-size-xs)",
            lineHeight: "var(--pl-font-line-height-body)",
            color: "var(--pl-color-fg)",
            background: "var(--pl-color-bg-subtle)",
            border: "var(--pl-border-width) solid var(--pl-color-border)",
            borderRadius: "var(--pl-radius)",
          }}
        >
          {JSON.stringify(entry.spec, null, 2)}
        </pre>
      </div>
      <Pair spec={entry.spec} />
    </section>
  );
}

export const SpecGallery: Story = {
  name: "Spec gallery",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--pl-space-6)" }}>
      <Guidance />
      {Object.entries(SPECS).map(([id, entry]) => (
        <SpecCard key={id} id={id} entry={entry} />
      ))}
    </div>
  ),
};
