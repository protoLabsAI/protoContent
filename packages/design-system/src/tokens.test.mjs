import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tokens, light, resolveTokenVars } from "./tokens.js";

const require = createRequire(import.meta.url);
// Preset reads dist/tokens.json; the CSS is the generated var layer. Both are
// the shipped artifacts, so the tests assert against them (not src/tokens.js).
const preset = require("../tailwind/preset.cjs");
const tokensCss = readFileSync(new URL("../dist/tokens.css", import.meta.url), "utf8");

const CHART_KEYS = [
  "series1",
  "series2",
  "series3",
  "series4",
  "series5",
  "series6",
  "series7",
  "series8",
  "grid",
  "axis",
];

const OKLCH_RE = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

function parseOklch(value, label) {
  const m = value.match(OKLCH_RE);
  assert.ok(m, `${label}: expected oklch(L C H), got "${value}"`);
  return { l: Number(m[1]), c: Number(m[2]), h: Number(m[3]) };
}

describe("tokens.color.chart", () => {
  it("exists and has all 10 chart keys", () => {
    assert.ok(tokens.color.chart, "tokens.color.chart must exist");
    for (const key of CHART_KEYS) {
      assert.ok(
        key in tokens.color.chart,
        `tokens.color.chart.${key} is missing`,
      );
    }
    assert.equal(
      Object.keys(tokens.color.chart).length,
      CHART_KEYS.length,
      "tokens.color.chart has unexpected extra keys",
    );
  });

  describe("series (dark)", () => {
    for (let i = 1; i <= 8; i++) {
      const key = `series${i}`;
      it(`${key} is a valid OKLCH color with L >= 0.65 on dark ground`, () => {
        const oklch = parseOklch(tokens.color.chart[key], key);
        assert.ok(
          oklch.l >= 0.65,
          `${key} luminance ${oklch.l} is below 0.65 — won't read on dark ground`,
        );
        assert.ok(
          oklch.c <= 0.16,
          `${key} chroma ${oklch.c} is too high — low-chroma palette only`,
        );
      });
    }
  });

  it("grid is a valid rgba color on dark", () => {
    const v = tokens.color.chart.grid;
    assert.match(
      v,
      /^rgba\(/,
      `chart.grid expected rgba(), got "${v}"`,
    );
  });

  it("axis matches fgMuted on dark", () => {
    assert.equal(
      tokens.color.chart.axis,
      tokens.color.fgMuted,
      "chart.axis must equal fgMuted",
    );
  });
});

describe("light.color.chart", () => {
  it("exists and has all 10 chart keys", () => {
    assert.ok(light.color.chart, "light.color.chart must exist");
    for (const key of CHART_KEYS) {
      assert.ok(
        key in light.color.chart,
        `light.color.chart.${key} is missing`,
      );
    }
    assert.equal(
      Object.keys(light.color.chart).length,
      CHART_KEYS.length,
      "light.color.chart has unexpected extra keys",
    );
  });

  describe("series (light)", () => {
    for (let i = 1; i <= 8; i++) {
      const key = `series${i}`;
      it(`${key} is a valid OKLCH color with L <= 0.60 on light ground`, () => {
        const oklch = parseOklch(light.color.chart[key], key);
        assert.ok(
          oklch.l <= 0.60,
          `${key} luminance ${oklch.l} is above 0.60 — may wash out on light ground`,
        );
        assert.ok(
          oklch.l >= 0.42,
          `${key} luminance ${oklch.l} is below 0.42 — too dark for light ground`,
        );
        assert.ok(
          oklch.c <= 0.18,
          `${key} chroma ${oklch.c} is too high — low-chroma palette only`,
        );
      });
    }
  });

  it("grid is a valid rgba color on light", () => {
    const v = light.color.chart.grid;
    assert.match(
      v,
      /^rgba\(/,
      `chart.grid expected rgba(), got "${v}"`,
    );
  });

  it("axis matches fgMuted on light", () => {
    assert.equal(
      light.color.chart.axis,
      light.color.fgMuted,
      "chart.axis must equal light fgMuted",
    );
  });
});

describe("chart hue distinctiveness", () => {
  it("dark series hues are spread across the spectrum (no two within 20° hue)", () => {
    const hues = [];
    for (let i = 1; i <= 8; i++) {
      const oklch = parseOklch(tokens.color.chart[`series${i}`], `series${i}`);
      hues.push(oklch.h);
    }
    for (let i = 0; i < hues.length; i++) {
      for (let j = i + 1; j < hues.length; j++) {
        const diff = Math.abs(hues[i] - hues[j]);
        const circularDiff = Math.min(diff, 360 - diff);
        assert.ok(
          circularDiff >= 20,
          `series${i + 1} (${hues[i]}°) and series${j + 1} (${hues[j]}°) are only ${circularDiff.toFixed(1)}° apart — not distinguishable enough`,
        );
      }
    }
  });

  it("light series hues match dark series hues (same anchor)", () => {
    for (let i = 1; i <= 8; i++) {
      const key = `series${i}`;
      const darkHue = parseOklch(tokens.color.chart[key], key).h;
      const lightHue = parseOklch(light.color.chart[key], key).h;
      assert.equal(
        darkHue,
        lightHue,
        `${key} hue drift: dark=${darkHue}°, light=${lightHue}°`,
      );
    }
  });
});

// Theme-invariant type scale. Steps 3xs→xl plus opt-in display, ascending. `base` is the anchor and
// must equal the pre-existing --pl-font-base-size / tokens.font.baseSize.
const FONT_SIZE_STEPS = [
  ["3xs", "10px"],
  ["2xs", "11px"],
  ["xs", "12px"],
  ["sm", "13px"],
  ["base", "14px"],
  ["lg", "16px"],
  ["xl", "18px"],
  ["display", "28px"],
];

/** Read a single `--pl-*: value;` declaration's value from the generated CSS. */
function cssVar(css, name) {
  const m = css.match(new RegExp(`${name}:\\s*([^;]+);`));
  assert.ok(m, `${name} not found in dist/tokens.css`);
  return m[1].trim();
}

/**
 * Slice out a top-level CSS block by selector, brace-matched so it survives the
 * nested `:root` inside the `@media` block. Returns the `{ … }` body.
 */
function extractBlock(css, selector) {
  const start = css.indexOf(selector);
  assert.ok(start !== -1, `selector "${selector}" not found in dist/tokens.css`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(open, i + 1);
  }
  throw new Error(`unbalanced braces after "${selector}"`);
}

describe("font size type scale (dist/tokens.css)", () => {
  it("defines all 8 --pl-font-size-* vars with the locked values", () => {
    for (const [step, value] of FONT_SIZE_STEPS) {
      assert.ok(
        tokensCss.includes(`--pl-font-size-${step}: ${value};`),
        `--pl-font-size-${step} should be ${value}`,
      );
    }
  });

  it("values increase strictly 3xs → display", () => {
    const pxs = FONT_SIZE_STEPS.map(([step]) =>
      parseFloat(cssVar(tokensCss, `--pl-font-size-${step}`)),
    );
    for (let i = 1; i < pxs.length; i++) {
      assert.ok(
        pxs[i] > pxs[i - 1],
        `step ${FONT_SIZE_STEPS[i][0]} (${pxs[i]}px) must exceed ${FONT_SIZE_STEPS[i - 1][0]} (${pxs[i - 1]}px)`,
      );
    }
  });

  it("--pl-font-size-base equals --pl-font-base-size (base is the anchor)", () => {
    assert.equal(
      cssVar(tokensCss, "--pl-font-size-base"),
      cssVar(tokensCss, "--pl-font-base-size"),
    );
  });

  it("no size var leaks into the light-theme blocks (scale is theme-invariant)", () => {
    for (const selector of [
      "@media (prefers-color-scheme: light)",
      ':root[data-theme="light"]',
    ]) {
      const body = extractBlock(tokensCss, selector);
      assert.ok(
        !body.includes("--pl-font-size-"),
        `${selector} must not redefine any --pl-font-size-* var`,
      );
    }
  });
});

describe("font size type scale (tailwind preset)", () => {
  const fontSize = preset.theme.extend.fontSize;

  it("exposes exactly base + the 8 ui-* keys (no default key overridden)", () => {
    assert.deepEqual(
      Object.keys(fontSize).sort(),
      ["base", "ui-2xs", "ui-3xs", "ui-base", "ui-display", "ui-lg", "ui-sm", "ui-xl", "ui-xs"].sort(),
    );
    // Guard the intent explicitly: bare xs/sm/lg/xl/2xl must stay Tailwind's.
    for (const bare of ["xs", "sm", "lg", "xl", "2xl", "3xs", "2xs"]) {
      assert.ok(
        !(bare in fontSize),
        `preset must not override Tailwind's default fontSize "${bare}"`,
      );
    }
  });

  it("ui-* keys match the type-scale values", () => {
    for (const [step, value] of FONT_SIZE_STEPS) {
      assert.equal(
        fontSize[`ui-${step}`],
        value,
        `fontSize.ui-${step} should be ${value}`,
      );
    }
  });

  it("base still equals tokens.font.baseSize", () => {
    assert.equal(fontSize.base, tokens.font.baseSize);
  });
});

// Theme-invariant radius scale. `--pl-radius` is the locked base (4px, unchanged);
// the md/lg/xl/pill steps soften progressively. 12px is sanctioned only as
// --pl-radius-xl on large overlays; pill (999px) is for badges/avatars/pills.
const RADIUS_VARS = [
  ["--pl-radius", "4px"],
  ["--pl-radius-md", "6px"],
  ["--pl-radius-lg", "8px"],
  ["--pl-radius-xl", "12px"],
  ["--pl-radius-pill", "999px"],
];

describe("radius scale (dist/tokens.css)", () => {
  it("defines all 5 --pl-radius* vars with the locked values", () => {
    for (const [name, value] of RADIUS_VARS) {
      assert.ok(
        tokensCss.includes(`${name}: ${value};`),
        `${name} should be ${value}`,
      );
    }
  });

  it("keeps the base --pl-radius at 4px (unchanged)", () => {
    assert.equal(cssVar(tokensCss, "--pl-radius"), "4px");
  });

  it("no radius var leaks into the light-theme blocks (scale is theme-invariant)", () => {
    for (const selector of [
      "@media (prefers-color-scheme: light)",
      ':root[data-theme="light"]',
    ]) {
      const body = extractBlock(tokensCss, selector);
      assert.ok(
        !body.includes("--pl-radius"),
        `${selector} must not redefine any --pl-radius* var`,
      );
    }
  });
});

describe("radius scale (dist/tokens.json)", () => {
  const parsed = JSON.parse(
    readFileSync(new URL("../dist/tokens.json", import.meta.url), "utf8"),
  );

  it("exposes radius + radiusMd/radiusLg/radiusXl/radiusPill with locked values", () => {
    assert.equal(parsed.radius, "4px");
    assert.equal(parsed.radiusMd, "6px");
    assert.equal(parsed.radiusLg, "8px");
    assert.equal(parsed.radiusXl, "12px");
    assert.equal(parsed.radiusPill, "999px");
  });
});

describe("radius scale (tailwind preset)", () => {
  const borderRadius = preset.theme.extend.borderRadius;

  it("exposes DEFAULT/md/lg/xl/full mapped to 4px/6px/8px/12px/999px", () => {
    assert.equal(borderRadius.DEFAULT, "4px");
    assert.equal(borderRadius.md, "6px");
    assert.equal(borderRadius.lg, "8px");
    assert.equal(borderRadius.xl, "12px");
    assert.equal(borderRadius.full, "999px");
  });

  it("DEFAULT still equals tokens.radius (base unchanged)", () => {
    assert.equal(borderRadius.DEFAULT, tokens.radius);
  });
});

// Spacing half-steps. The three additions sit between the existing integer
// rungs; the `_` in the var name is intentional (a custom property can't hold a
// dot). They are theme-invariant — nothing about spacing lives in `light`.
const SPACE_HALF_STEPS = [
  ["0_5", "2px"], // hairline/nudge
  ["1_5", "6px"], // dense gaps
  ["2_5", "10px"], // between 8 and 12
];

// The existing integer ladder — must survive the additions unchanged.
const SPACE_INTEGER_STEPS = [
  ["1", "4px"],
  ["2", "8px"],
  ["3", "12px"],
  ["4", "16px"],
  ["5", "20px"],
  ["6", "24px"],
  ["8", "32px"],
  ["12", "48px"],
];

// Sizes that were deliberately ruled out — no --pl-space-* may carry them.
const RULED_OUT_SPACE = ["3px", "5px", "7px", "9px", "14px"];

describe("spacing half-steps (dist/tokens.css)", () => {
  it("declares --pl-space-0_5/1_5/2_5 in :root with 2px/6px/10px", () => {
    for (const [step, value] of SPACE_HALF_STEPS) {
      assert.ok(
        tokensCss.includes(`--pl-space-${step}: ${value};`),
        `--pl-space-${step} should be ${value}`,
      );
    }
  });

  it("keeps every existing --pl-space-* integer var at its current value", () => {
    for (const [step, value] of SPACE_INTEGER_STEPS) {
      assert.equal(
        cssVar(tokensCss, `--pl-space-${step}`),
        value,
        `--pl-space-${step} should still be ${value}`,
      );
    }
  });

  it("declares no --pl-space-* var for a ruled-out size (3/5/7/9/14px)", () => {
    const declared = [...tokensCss.matchAll(/--pl-space-[\w]+:\s*([^;]+);/g)].map(
      (m) => m[1].trim(),
    );
    for (const ruledOut of RULED_OUT_SPACE) {
      assert.ok(
        !declared.includes(ruledOut),
        `no --pl-space-* var may carry the ruled-out value ${ruledOut}`,
      );
    }
  });

  it("no space var leaks into the light-theme blocks (scale is theme-invariant)", () => {
    for (const selector of [
      "@media (prefers-color-scheme: light)",
      ':root[data-theme="light"]',
    ]) {
      const body = extractBlock(tokensCss, selector);
      for (const [step] of SPACE_HALF_STEPS) {
        assert.ok(
          !body.includes(`--pl-space-${step}`),
          `${selector} must not redefine --pl-space-${step}`,
        );
      }
    }
  });
});

describe("spacing half-steps (tailwind preset)", () => {
  const spacing = preset.theme.extend.spacing;

  it("exposes the half-steps under Tailwind's dotted keys 0.5/1.5/2.5 = 2px/6px/10px", () => {
    assert.equal(spacing["0.5"], "2px");
    assert.equal(spacing["1.5"], "6px");
    assert.equal(spacing["2.5"], "10px");
  });

  it("does NOT also expose the token's `_` spellings", () => {
    for (const key of ["0_5", "1_5", "2_5"]) {
      assert.ok(!(key in spacing), `preset must not expose spacing key "${key}"`);
    }
  });

  it("keeps every existing integer spacing key at its current value", () => {
    for (const [step, value] of SPACE_INTEGER_STEPS) {
      assert.equal(spacing[step], value, `spacing["${step}"] should still be ${value}`);
    }
  });
});

describe("resolveTokenVars resolves underscore-bearing var names", () => {
  // The half-step vars carry `_` (a dot is illegal in a custom-property name).
  // resolveTokenVars's regex must include `_` in its name class, or a value that
  // references one would fall through to the cycle guard and throw.
  it("resolves each --pl-space-{0_5,1_5,2_5} to its literal", () => {
    for (const [step, value] of SPACE_HALF_STEPS) {
      assert.equal(resolveTokenVars(`var(--pl-space-${step})`), value);
    }
  });

  it("resolves a var() embedded alongside other text", () => {
    assert.equal(
      resolveTokenVars("0 var(--pl-space-1_5) 0 var(--pl-space-2_5)"),
      "0 6px 0 10px",
    );
  });
});
