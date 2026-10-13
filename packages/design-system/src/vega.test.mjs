// vega.test.mjs — @protolabsai/design/vega (protoContent#571, theme function only).
// Pins the Vega-Lite config contract: shell.js parity, the sequential/diverging ramp
// additions (hex stops, since d3-color can't interpolate oklch), the legend/axis knobs,
// the token fallbacks, the no-DOM tooltip theme, and — the crux — that buildVegaConfig
// is self-contained enough to be vendored via toString() into a bare sandbox.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "vega-lite";
import * as vega from "vega";

import { buildVegaConfig, vegaTooltipTheme, vegaTheme, VEGA_THEME_TOKENS } from "./vega.js";
import { tokens, light, flatten } from "./tokens.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const HEX = /^#[0-9a-f]{6}$/i;
const darkSeries = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => tokens.color.chart["series" + n]);
const lightSeries = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => light.color.chart["series" + n]);

// ── r1: self-containment ──────────────────────────────────────────────────────────────
// buildVegaConfig.toString() evaluated in a fresh vm context (no bindings beyond JS
// built-ins) must reproduce the imported function's output exactly.
test("r1: buildVegaConfig runs in a bare vm context and matches the import (self-contained)", () => {
  const isolated = vm.runInNewContext("(" + buildVegaConfig.toString() + ")");
  assert.equal(typeof isolated, "function");
  // Normalize through JSON: the isolated config's objects carry the vm realm's Array/Object
  // prototypes, which deepStrictEqual rejects cross-realm even when every value is identical.
  // That `isolated(tok)` RUNS (no ReferenceError) and yields identical content is the proof
  // of self-containment — an outer reference would throw the moment it's called.
  const norm = (x) => JSON.parse(JSON.stringify(x));
  const cases = [
    flatten(tokens),
    { ...flatten(tokens), ...flatten(light) },
    { "--pl-color-bg": "#112233" }, // partial
    {}, // empty — all fallbacks
  ];
  for (const tok of cases) {
    assert.deepEqual(norm(isolated(tok)), norm(buildVegaConfig(tok)));
  }
  // Called with NO argument it must still not throw (tok || {}).
  assert.deepEqual(norm(isolated()), norm(buildVegaConfig()));
});

// ── r2: dark defaults ─────────────────────────────────────────────────────────────────
test("r2: vegaTheme() returns the dark defaults from tokens.js", () => {
  const cfg = vegaTheme();
  assert.deepEqual(cfg.range.category, darkSeries);
  assert.equal(cfg.background, tokens.color.bg);
  assert.equal(cfg.axis.gridColor, tokens.color.chart.grid);
  assert.equal(cfg.axis.domainColor, tokens.color.chart.axis);
  assert.equal(cfg.title.color, tokens.color.fg);
  assert.equal(cfg.mark.color, darkSeries[0]);
});

// ── r3: light mode ────────────────────────────────────────────────────────────────────
test("r3: vegaTheme({}, {mode:'light'}) uses the light palette", () => {
  const cfg = vegaTheme({}, { mode: "light" });
  assert.deepEqual(cfg.range.category, lightSeries);
  assert.equal(cfg.background, light.color.bg);
  assert.equal(cfg.title.color, light.color.fg);
  assert.equal(cfg.axis.gridColor, light.color.chart.grid);
  assert.equal(cfg.axis.domainColor, light.color.chart.axis);
  // font is theme-invariant (not in `light`) — still the dark/default sans.
  assert.equal(cfg.font, flatten(tokens)["--pl-font-sans"]);
});

// ── r4: caller override hits exactly the passed keys ──────────────────────────────────
test("r4: a caller token overrides exactly its key, nothing else", () => {
  const base = vegaTheme();
  const over = vegaTheme({ "--pl-color-chart-series3": "#abcdef" });
  // series3 feeds only range.category[2] (not the ramp/diverging stops nor mark).
  assert.notEqual(base.range.category[2], "#abcdef");
  assert.equal(over.range.category[2], "#abcdef");
  const patched = JSON.parse(JSON.stringify(base));
  patched.range.category[2] = "#abcdef";
  assert.deepEqual(over, patched);
});

// ── r5: ramp / heatmap / diverging are hex in both modes ──────────────────────────────
test("r5: range.ramp, range.heatmap and range.diverging are all #rrggbb (no oklch)", () => {
  for (const cfg of [vegaTheme(), vegaTheme({}, { mode: "light" })]) {
    assert.deepEqual(cfg.range.ramp, cfg.range.heatmap);
    assert.equal(cfg.range.ramp.length, 2);
    assert.equal(cfg.range.diverging.length, 3);
    for (const stop of [...cfg.range.ramp, ...cfg.range.heatmap, ...cfg.range.diverging]) {
      assert.match(stop, HEX, `stop ${stop} is not #rrggbb`);
    }
  }
});

// ── r6: the overflow-handling knobs ───────────────────────────────────────────────────
test("r6: legend + axis limit knobs are set", () => {
  const cfg = vegaTheme();
  assert.equal(cfg.legend.columns, 4);
  assert.equal(cfg.legend.symbolLimit, 0);
  assert.equal(cfg.legend.orient, "bottom");
  assert.equal(cfg.legend.direction, "horizontal");
  assert.equal(cfg.legend.labelLimit, 200);
  assert.equal(cfg.axis.labelLimit, 120);
});

// The 280px Bar story fixture, kept local so design tests do not depend on UI.
const bar = {
  width: 280,
  height: 200,
  data: {
    values: [
      { segment: "Quarterly revenue from the EMEA enterprise segment", value: 128 },
      { segment: "Self-serve subscriptions", value: 54 },
      { segment: "Professional services", value: -37 },
      { segment: "Legacy licenses", value: -82 },
    ],
  },
  mark: "bar",
  encoding: {
    x: { field: "value", type: "quantitative", title: "Net change" },
    y: { field: "segment", type: "nominal", title: "Segment", sort: "-x" },
  },
};
const { data: barData, mark: barMark, ...barView } = bar;
const compositions = {
  single: bar,
  layered: { ...barView, data: barData, layer: [{ mark: barMark }, { mark: barMark }] },
  hconcat: { hconcat: [bar, { ...bar, width: 140 }] },
  facet: {
    data: barData,
    facet: { field: "segment", type: "nominal" },
    spec: { ...barView, mark: barMark },
  },
  repeat: {
    data: { values: barData.values.map((row) => ({ ...row, previous: row.value / 2 })) },
    repeat: { column: ["value", "previous"] },
    spec: {
      ...barView,
      mark: barMark,
      encoding: { ...bar.encoding, x: { field: { repeat: "column" }, type: "quantitative" } },
    },
  },
};

for (const [name, spec] of Object.entries(compositions)) {
  test(`axis label budget compiles and runs in a ${name} view`, async () => {
    for (const mode of ["dark", "light"]) {
      const compiled = compile(spec, { config: vegaTheme({}, { mode }) }).spec;
      const errors = [];
      // Vega can log dataflow errors without rejecting runAsync; capture those too.
      const logger = vega.logger();
      logger.error = (...args) => { errors.push(args); return logger; };
      const view = new vega.View(vega.parse(compiled), { renderer: "none", logger });
      try {
        await view.runAsync();
        assert.deepEqual(errors, [], `${name}/${mode} runtime errors`);
        const limits = [];
        function visit(node) {
          if (node.role === "axis-label") {
            limits.push(...node.items.map((item) => item.limit));
          }
          for (const item of node.items || []) visit(item);
        }
        visit(view.scenegraph().root);
        assert.ok(limits.length > 0, `${name}/${mode} must render axis labels`);
        assert.ok(limits.every((limit) => limit === 120), `${name}/${mode} label limits`);
      } finally {
        view.finalize();
      }
    }
  });
}

// ── r7: token fallbacks, no throw ─────────────────────────────────────────────────────
test("r7: absent tokens fall back without throwing (series→accent, grid→border, axis→fg-muted)", () => {
  // Nothing at all — pure literal defaults, must not throw and must still be hex ramps.
  const empty = buildVegaConfig({});
  assert.equal(empty.mark.color, "#9b87f2"); // accent literal
  assert.deepEqual(empty.range.category, new Array(8).fill("#9b87f2"));
  for (const stop of [...empty.range.ramp, ...empty.range.diverging]) assert.match(stop, HEX);

  // series absent → every slot is the accent.
  const noSeries = buildVegaConfig({ "--pl-color-accent": "#123456" });
  assert.deepEqual(noSeries.range.category, new Array(8).fill("#123456"));
  assert.equal(noSeries.mark.color, "#123456");

  // chart-grid absent → border.
  const noGrid = buildVegaConfig({ "--pl-color-border": "rgba(1,2,3,0.5)" });
  assert.equal(noGrid.axis.gridColor, "rgba(1,2,3,0.5)");

  // chart-axis absent → fg-muted.
  const noAxis = buildVegaConfig({ "--pl-color-fg-muted": "#777777" });
  assert.equal(noAxis.axis.domainColor, "#777777");
  assert.equal(noAxis.axis.tickColor, "#777777");
});

// ── r8: tooltip theme from the ground's luminance, no DOM ──────────────────────────────
test("r8: vegaTooltipTheme resolves dark/light from hex, rgb and oklch; unparseable → dark", () => {
  // hex
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "#0a0a0c" }), "dark");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "#ffffff" }), "light");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "#fff" }), "light");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "#f6f7f9" }), "light");
  // rgb / rgba
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "rgb(10,10,12)" }), "dark");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "rgba(246, 247, 249, 1)" }), "light");
  // oklch — L as 0–1 and as a percentage
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "oklch(0.2 0 0)" }), "dark");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "oklch(0.95 0.01 290)" }), "light");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "oklch(20% 0 0)" }), "dark");
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "oklch(95% 0 0)" }), "light");
  // unparseable and absent → dark
  assert.equal(vegaTooltipTheme({ "--pl-color-bg": "chartreuse" }), "dark");
  assert.equal(vegaTooltipTheme({}), "dark");
  assert.equal(vegaTooltipTheme(), "dark");
});

// ── r9: no DOM references in the module source ────────────────────────────────────────
test("r9: vega.js references no document/window/getComputedStyle", () => {
  const src = readFileSync(resolve(__dirname, "vega.js"), "utf8");
  assert.doesNotMatch(src, /\bdocument\b/);
  assert.doesNotMatch(src, /\bwindow\b/);
  assert.doesNotMatch(src, /getComputedStyle/);
});

// ── VEGA_THEME_TOKENS — the frozen input contract ─────────────────────────────────────
test("VEGA_THEME_TOKENS is a frozen list of the --pl-* names the config reads", () => {
  assert.ok(Object.isFrozen(VEGA_THEME_TOKENS));
  assert.ok(Array.isArray(VEGA_THEME_TOKENS));
  for (const name of VEGA_THEME_TOKENS) assert.match(name, /^--pl-/);
  for (let i = 1; i <= 8; i++) assert.ok(VEGA_THEME_TOKENS.includes("--pl-color-chart-series" + i));
  assert.ok(VEGA_THEME_TOKENS.includes("--pl-color-bg"));
});
