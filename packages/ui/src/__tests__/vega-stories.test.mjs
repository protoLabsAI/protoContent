// vega-stories.test.mjs — pins the Charts/Vega-Lite specs (packages/ui/src/vega-specs.ts).
//
// The whole point of those specs is that they carry NO theming: colour, fonts and
// background all come from `vegaTheme()` at @protolabsai/design/vega, derived from the
// operator's live `--pl-*` tokens, so a chart follows the operator into dark or light.
// This test walks every spec and fails if one smuggles in its own look — a colour /
// fill / stroke literal, or a `scheme`/`range`/`config`/`background`/`font` key. It also
// asserts the specs still cover the hard cases: 7+ chart kinds, a 9-series spec, a
// negative value, a 40+ character label, and a signed/diverging heat map.
//
// Same harness shape as foundations.stories.test.mjs: compile the .ts with esbuild
// (the `import type` is erased, so nothing vega-lite is pulled in) and import it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Compile vega-specs.ts (no runtime deps; the type import is erased) ──────────
const outfile = resolve(__dirname, "../../node_modules/.cache/pl-ui-tests/vega-specs.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  entryPoints: [resolve(__dirname, "../vega-specs.ts")],
  bundle: true,
  packages: "external",
  format: "esm",
  outfile,
});

const { SPECS, TOOLTIP_SPEC, ALL_SPECS } = await import(outfile);

// The seven chart kinds the Charts/Vega-Lite stories ship.
const REQUIRED_KINDS = ["Bar", "Line", "Area", "Point", "Arc", "HeatMap", "StackedBar"];

// Keys a minimal spec must never carry — theming belongs to vegaTheme(), not the spec.
const FORBIDDEN_KEYS = ["scheme", "range", "config", "background", "font"];

// A string value that looks like a hard-coded colour (hex or a CSS colour function).
const COLOR_LITERAL = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\s*\(/i;

// Walk every node of a spec, calling visit(key, value) for each key/value pair. The
// top-level key is null.
function walk(node, visit, key = null) {
  visit(key, node);
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit);
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) walk(v, visit, k);
  }
}

// All inline data rows across one spec (every `data.values` array in the tree).
function dataRows(spec) {
  const rows = [];
  walk(spec, (key, value) => {
    if (key === "values" && Array.isArray(value)) {
      for (const row of value) if (row && typeof row === "object") rows.push(row);
    }
  });
  return rows;
}

test("every spec is exported and ALL_SPECS covers them", () => {
  assert.ok(SPECS && typeof SPECS === "object", "SPECS is exported");
  assert.ok(TOOLTIP_SPEC && TOOLTIP_SPEC.spec, "TOOLTIP_SPEC is exported");
  assert.ok(Array.isArray(ALL_SPECS), "ALL_SPECS is an array");
  assert.equal(ALL_SPECS.length, Object.keys(SPECS).length + 1, "ALL_SPECS = chart kinds + tooltip spec");
});

test("ships at least 7 chart kinds, including all the required ones", () => {
  const kinds = Object.keys(SPECS);
  assert.ok(kinds.length >= 7, `expected >= 7 chart kinds, got ${kinds.length}`);
  for (const kind of REQUIRED_KINDS) {
    assert.ok(kinds.includes(kind), `missing chart kind ${kind}`);
  }
});

test("no colour/fill/stroke literals and no scheme/range/config/background/font keys", () => {
  for (const { title, spec } of ALL_SPECS) {
    assert.ok(spec, `${title} has a spec`);
    walk(spec, (key, value) => {
      if (key !== null) {
        assert.ok(
          !FORBIDDEN_KEYS.includes(key),
          `${title}: forbidden key "${key}" — theming belongs to vegaTheme(), not the spec`,
        );
        // A colour/fill/stroke KEY with a string value is a literal paint. (An
        // `encoding.color` channel is an object — a field reference — and is allowed.)
        if ((key === "color" || key === "fill" || key === "stroke") && typeof value === "string") {
          assert.fail(`${title}: "${key}" is set to a literal "${value}" — remove it, the theme paints marks`);
        }
      }
      if (typeof value === "string") {
        assert.doesNotMatch(value, COLOR_LITERAL, `${title}: string "${value}" looks like a hard-coded colour`);
      }
    });
  }
});

test("a spec has at least 9 distinct series (legend wrapping)", () => {
  let maxDistinct = 0;
  for (const { spec } of ALL_SPECS) {
    const rows = dataRows(spec);
    const byField = {};
    for (const row of rows) {
      for (const [field, v] of Object.entries(row)) {
        if (typeof v === "string") (byField[field] ||= new Set()).add(v);
      }
    }
    for (const set of Object.values(byField)) maxDistinct = Math.max(maxDistinct, set.size);
  }
  assert.ok(maxDistinct >= 9, `expected a spec with >= 9 distinct series, max distinct was ${maxDistinct}`);
});

test("a spec carries a negative value", () => {
  const hasNegative = ALL_SPECS.some(({ spec }) =>
    dataRows(spec).some((row) => Object.values(row).some((v) => typeof v === "number" && v < 0)),
  );
  assert.ok(hasNegative, "expected at least one negative value across the specs");
});

test("a spec carries a label longer than 40 characters", () => {
  let longest = 0;
  for (const { spec } of ALL_SPECS) {
    for (const row of dataRows(spec)) {
      for (const v of Object.values(row)) if (typeof v === "string") longest = Math.max(longest, v.length);
    }
  }
  assert.ok(longest > 40, `expected a label > 40 chars, longest was ${longest}`);
});

test("the heat map is signed/diverging (values on both sides of zero)", () => {
  const rows = dataRows(SPECS.HeatMap.spec);
  const deltas = rows.map((r) => r.delta).filter((v) => typeof v === "number");
  assert.ok(deltas.length > 0, "HeatMap has numeric deltas");
  assert.ok(Math.min(...deltas) < 0, "HeatMap has a negative delta");
  assert.ok(Math.max(...deltas) > 0, "HeatMap has a positive delta");
});
