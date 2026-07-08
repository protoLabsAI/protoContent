import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tokens, light } from "./tokens.js";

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
