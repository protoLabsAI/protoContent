/**
 * video-motion.test.mjs — protoLabs bookends v1 (#606 slice 1).
 *
 * Exercises the ACTUAL behavior of the pure easing helper (src/video-motion.js)
 * and the three motion tokens it feeds into the shipped artifacts
 * (dist/tokens.css + dist/tokens.json). Two distinct contracts are checked and
 * kept distinct on purpose:
 *   • videoEase() is the EXACT easeInOutCubic — endpoints, clamping, rejection
 *     of non-finite input, monotonicity, rotational symmetry, quarter points.
 *   • `--pl-motion-ease-video` is a CSS `linear()` APPROXIMATION of that exact
 *     curve — generated from the same function, >= 8-dp stops, exact endpoints,
 *     and reconstructable to within 4e-4 of videoEase across a dense grid.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  videoEase,
  videoEaseSamples,
  videoEaseLinearStops,
  VIDEO_EASE_SAMPLES,
  VIDEO_MOTION_MS,
} from "./video-motion.js";

const tokensCss = readFileSync(new URL("../dist/tokens.css", import.meta.url), "utf8");
const tokensJson = JSON.parse(readFileSync(new URL("../dist/tokens.json", import.meta.url), "utf8"));

/** Read one `--pl-*: value;` declaration's value from a CSS block. */
function cssVar(css, name) {
  const m = css.match(new RegExp(`${name.replace(/[-]/g, "\\$&")}:\\s*([^;]+);`));
  assert.ok(m, `${name} not found`);
  return m[1].trim();
}

/** Brace-matched top-level block body for a selector (survives nested `:root`). */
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

const rootBlock = extractBlock(tokensCss, ":root {");

// ── The exact runtime curve ────────────────────────────────────────────────

describe("videoEase — exact finite-clamped easeInOutCubic", () => {
  it("hits its endpoints and midpoint exactly", () => {
    assert.equal(videoEase(0), 0);
    assert.equal(videoEase(1), 1);
    assert.equal(videoEase(0.5), 0.5); // the branch seam is continuous
  });

  it("has the cubic's exact quarter points (0.0625 / 0.9375)", () => {
    assert.equal(videoEase(0.25), 0.0625);
    assert.equal(videoEase(0.75), 0.9375);
  });

  it("clamps finite progress outside [0,1] to the nearest endpoint", () => {
    assert.equal(videoEase(-1), 0);
    assert.equal(videoEase(-0.0001), 0);
    assert.equal(videoEase(2), 1);
    assert.equal(videoEase(1.0001), 1);
  });

  it("rejects non-finite / non-number progress instead of returning garbage", () => {
    for (const bad of [NaN, Infinity, -Infinity, "0.5", null, undefined, {}]) {
      assert.throws(() => videoEase(bad), TypeError, `expected ${String(bad)} to throw`);
    }
  });

  it("stays strictly increasing and in-range across a dense grid", () => {
    let prev = -Infinity;
    for (let i = 0; i <= 10000; i++) {
      const y = videoEase(i / 10000);
      assert.ok(y >= 0 && y <= 1, `out of range at ${i}: ${y}`);
      assert.ok(y > prev, `not strictly increasing at ${i}: ${y} <= ${prev}`);
      prev = y;
    }
  });

  it("is rotationally symmetric about (0.5, 0.5): E(u) + E(1-u) = 1", () => {
    for (let i = 0; i <= 1000; i++) {
      const u = i / 1000;
      assert.ok(
        Math.abs(videoEase(u) + videoEase(1 - u) - 1) < 1e-12,
        `symmetry broken at u=${u}`,
      );
    }
  });
});

// ── The samples and the CSS linear() approximation ─────────────────────────

describe("videoEaseSamples", () => {
  it(`returns ${VIDEO_EASE_SAMPLES} samples from E(0)=0 to E(1)=1`, () => {
    const ys = videoEaseSamples();
    assert.equal(ys.length, VIDEO_EASE_SAMPLES);
    assert.equal(ys[0], 0);
    assert.equal(ys[ys.length - 1], 1);
    for (const y of ys) assert.ok(Number.isFinite(y) && y >= 0 && y <= 1);
  });

  it("samples the canonical curve at i/64 (same function, no re-derivation)", () => {
    const ys = videoEaseSamples();
    const n = ys.length - 1;
    for (let i = 0; i <= n; i++) assert.equal(ys[i], videoEase(i / n));
  });

  it("rejects an invalid sample count", () => {
    for (const bad of [1, 0, -5, 2.5, NaN]) {
      assert.throws(() => videoEaseSamples(bad), RangeError);
    }
  });
});

describe("videoEaseLinearStops — CSS linear() approximation", () => {
  const stops = videoEaseLinearStops();

  it(`is a linear() of exactly ${VIDEO_EASE_SAMPLES} stops`, () => {
    assert.match(stops, /^linear\(.*\)$/);
    const inner = stops.slice("linear(".length, -1).split(",").map((s) => s.trim());
    assert.equal(inner.length, VIDEO_EASE_SAMPLES);
  });

  it("emits exact endpoints and >= 8-dp interior stops", () => {
    const inner = stops.slice("linear(".length, -1).split(",").map((s) => s.trim());
    assert.equal(inner[0], "0"); // exact start
    assert.equal(inner[inner.length - 1], "1"); // exact end
    for (let i = 1; i < inner.length - 1; i++) {
      assert.match(inner[i], /^\d\.\d{8,}$/, `interior stop ${i} lacks >= 8 decimals: ${inner[i]}`);
    }
  });

  it("is generated from videoEase itself — every stop == E(i/64) serialized", () => {
    const inner = stops.slice("linear(".length, -1).split(",").map((s) => s.trim());
    const n = inner.length - 1;
    for (let i = 0; i <= n; i++) {
      const expected = i === 0 ? "0" : i === n ? "1" : videoEase(i / n).toFixed(8);
      assert.equal(inner[i], expected, `stop ${i} is not the serialized videoEase sample`);
    }
  });

  it("scales to any sample count (3 → exact 0 / 0.5 / 1)", () => {
    assert.equal(videoEaseLinearStops(3), "linear(0, 0.50000000, 1)");
  });

  it("reconstructs to within 4e-4 of the exact curve, exact at the endpoints", () => {
    // Parse the SERIALIZED stops back (the values the browser actually sees),
    // rebuild the piecewise-linear interpolant, and compare to exact videoEase.
    const nums = stops.slice("linear(".length, -1).split(",").map((s) => Number(s.trim()));
    const n = nums.length - 1;
    const piecewise = (u) => {
      const x = u * n;
      const i = Math.min(n - 1, Math.floor(x));
      return nums[i] + (nums[i + 1] - nums[i]) * (x - i);
    };
    assert.equal(piecewise(0), 0); // exact endpoints
    assert.equal(piecewise(1), 1);
    let maxErr = 0;
    for (let k = 0; k <= 50000; k++) {
      maxErr = Math.max(maxErr, Math.abs(piecewise(k / 50000) - videoEase(k / 50000)));
    }
    assert.ok(maxErr <= 0.0004, `serialized-curve error ${maxErr} exceeds 4e-4 budget`);
    // ...but it IS an approximation, not the exact cubic — guard against anyone
    // mistaking the linear() for the runtime curve.
    assert.ok(maxErr > 1e-6, `approximation is suspiciously exact (${maxErr}) — expected a real gap`);
  });
});

describe("VIDEO_MOTION_MS — fixed, frozen durations", () => {
  it("is 600ms shot / 300ms bumper fade", () => {
    assert.equal(VIDEO_MOTION_MS.shot, 600);
    assert.equal(VIDEO_MOTION_MS.bumperFade, 300);
  });
  it("is frozen (canonical, not mutable at runtime)", () => {
    assert.ok(Object.isFrozen(VIDEO_MOTION_MS));
  });
});

// ── The shipped artifacts: exactly three new vars, eight preserved ──────────

const NEW_MOTION_VARS = {
  "--pl-motion-duration-shot": "600ms",
  "--pl-motion-duration-bumper-fade": "300ms",
  "--pl-motion-ease-video": videoEaseLinearStops(),
};

const EXISTING_MOTION_VARS = {
  "--pl-motion-fast": "120ms",
  "--pl-motion-base": "200ms",
  "--pl-motion-theme": "400ms",
  "--pl-motion-loading": "1000ms",
  "--pl-motion-status": "2000ms",
  "--pl-motion-ease": "ease",
  "--pl-motion-ease-in-out": "ease-in-out",
  "--pl-motion-linear": "linear",
};

describe("dist/tokens.css — emitted motion vars", () => {
  it("adds exactly the three approved motion vars with 600 / 300 / linear() values", () => {
    for (const [name, value] of Object.entries(NEW_MOTION_VARS)) {
      assert.equal(cssVar(rootBlock, name), value, `${name} wrong or missing`);
    }
  });

  it("keeps all eight existing motion tokens at their exact values", () => {
    for (const [name, value] of Object.entries(EXISTING_MOTION_VARS)) {
      assert.equal(cssVar(rootBlock, name), value, `${name} drifted`);
    }
  });

  it(":root declares exactly the 11 motion vars (8 existing + 3 new, nothing else)", () => {
    const declared = [...rootBlock.matchAll(/(--pl-motion-[a-z0-9-]+):/g)].map((m) => m[1]).sort();
    const expected = [
      ...Object.keys(EXISTING_MOTION_VARS),
      ...Object.keys(NEW_MOTION_VARS),
    ].sort();
    assert.deepEqual(declared, expected);
  });

  it("the new motion vars are theme-invariant — absent from both light blocks", () => {
    for (const selector of ['@media (prefers-color-scheme: light)', ':root[data-theme="light"]']) {
      const body = extractBlock(tokensCss, selector);
      for (const name of Object.keys(NEW_MOTION_VARS)) {
        assert.ok(!body.includes(name), `${name} must not appear under ${selector}`);
      }
    }
  });

  it("the ease-video linear() carries 65 stops with exact 0 / 1 endpoints", () => {
    const inner = cssVar(rootBlock, "--pl-motion-ease-video")
      .replace(/^linear\(/, "")
      .replace(/\)$/, "")
      .split(",")
      .map((s) => s.trim());
    assert.equal(inner.length, VIDEO_EASE_SAMPLES);
    assert.equal(inner[0], "0");
    assert.equal(inner[inner.length - 1], "1");
  });
});

describe("dist/tokens.json — emitted motion section", () => {
  it("exposes the three new keys with the derived values", () => {
    assert.equal(tokensJson.motion.durationShot, "600ms");
    assert.equal(tokensJson.motion.durationBumperFade, "300ms");
    assert.equal(tokensJson.motion.easeVideo, videoEaseLinearStops());
  });

  it("preserves the eight existing motion keys unchanged", () => {
    assert.equal(tokensJson.motion.fast, "120ms");
    assert.equal(tokensJson.motion.base, "200ms");
    assert.equal(tokensJson.motion.theme, "400ms");
    assert.equal(tokensJson.motion.loading, "1000ms");
    assert.equal(tokensJson.motion.status, "2000ms");
    assert.equal(tokensJson.motion.ease, "ease");
    assert.equal(tokensJson.motion.easeInOut, "ease-in-out");
    assert.equal(tokensJson.motion.linear, "linear");
  });
});

describe("existing color overrides are untouched by this additive change", () => {
  // Full color coverage lives in tokens.test.mjs; this is a representative
  // spot-check that the dark defaults and the light/forced overrides still ship.
  it("keeps the dark defaults (bg / accent) in :root", () => {
    assert.equal(cssVar(rootBlock, "--pl-color-bg"), "#0a0a0c");
    assert.equal(cssVar(rootBlock, "--pl-color-accent"), "#9b87f2");
  });

  it("keeps the light overrides (bg / accent) in both light blocks", () => {
    for (const selector of ['@media (prefers-color-scheme: light)', ':root[data-theme="light"]']) {
      const body = extractBlock(tokensCss, selector);
      assert.equal(cssVar(body, "--pl-color-bg"), "#f6f7f9");
      assert.equal(cssVar(body, "--pl-color-accent"), "#6164ef");
    }
  });

  it("keeps the forced-dark overrides (bg / accent) under [data-theme=\"dark\"]", () => {
    const body = extractBlock(tokensCss, ':root[data-theme="dark"]');
    assert.equal(cssVar(body, "--pl-color-bg"), "#0a0a0c");
    assert.equal(cssVar(body, "--pl-color-accent"), "#9b87f2");
  });
});
