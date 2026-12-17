/**
 * Locks in the invariants behind docs/design/token-audit.md so the audit's
 * counts and orphan set can't silently rot. This test replicates the build's
 * flatten()/kebab() (build.mjs:25-34) to reason about the EMITTED --pl-* var
 * names, then asserts the facts each audit finding is measured against. If a
 * token is added, removed, or renamed, the failing assertion is a signal to
 * refresh the audit doc.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { tokens, light } from "./tokens.js";

// Mirror of scripts/build.mjs — keep in lock-step with the generator.
const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
function flatten(obj, prefix, acc) {
  for (const [k, v] of Object.entries(obj)) {
    const name = `${prefix}-${kebab(k)}`;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, name, acc);
    else acc[name] = String(v);
  }
  return acc;
}

const flat = flatten(tokens, "--pl", {});
const vars = Object.keys(flat);

// The audit enumerated exactly this many emitted variables (build log:
// "wrote dist/tokens.css (N vars, ...)"). A drift here means the catalog in
// §A and the counts in the doc's Method section need updating.
// 67 → 74: added the --pl-font-size-* type scale (3xs..xl, 7 steps).
// 74 → 78: added the radius scale --pl-radius-{md,lg,xl,pill} (base --pl-radius unchanged).
// 78 → 81: added the space half-steps --pl-space-{0_5,1_5,2_5}.
// 81 → 82: added the opt-in display size for single-value readouts.
// 82 → 85: added the video-bookend motion tokens --pl-motion-{duration-shot,
//          duration-bumper-fade,ease-video} (#606 slice 1).
// 85 → 86: added the text-tone warning --pl-color-status-warning-fg (#696 slice 1).
// 86 → 89: added the measure (width) tokens --pl-measure-{narrow,base,wide} (#706).
const EXPECTED_VAR_COUNT = 89;

// §A — orphaned at the "no live consumer" level (catalog/dist-only). Locking
// the names keeps §A truthful; feature ds_tokens_prune_orphans updates this.
const ORPHANED_VARS = [
  "--pl-color-brand-lavender-deep",
  "--pl-gradient-brand-light",
  "--pl-motion-theme",
  "--pl-space-12",
];

// Sanity anchors: tokens the audit asserts DO have real consumers.
const LIVE_VARS = [
  "--pl-color-brand-indigo-deep",
  "--pl-space-5",
  "--pl-motion-loading",
  "--pl-motion-status",
];

describe("token vocabulary — audit invariants", () => {
  it(`emits exactly ${EXPECTED_VAR_COUNT} --pl-* variables`, () => {
    assert.equal(
      vars.length,
      EXPECTED_VAR_COUNT,
      `emitted var count changed (${vars.length}); refresh docs/design/token-audit.md`,
    );
  });

  it("kebab-cases nested camelCase paths under the --pl prefix", () => {
    // The naming convention the whole audit is measured against.
    assert.equal(flat["--pl-color-brand-lavender-light"], tokens.color.brand.lavenderLight);
    assert.equal(flat["--pl-color-fg-on-accent"], tokens.color.fgOnAccent);
    assert.ok(vars.every((v) => v.startsWith("--pl-")), "every var uses the --pl namespace");
    assert.ok(vars.every((v) => !/[A-Z]/.test(v)), "no camelCase leaked into a var name");
  });

  describe("§A orphaned tokens (defined, no live consumer)", () => {
    for (const v of ORPHANED_VARS) {
      it(`${v} is still emitted (catalogued as orphaned)`, () => {
        assert.ok(vars.includes(v), `${v} missing — audit §A is stale`);
      });
    }

    it("gradient.brandLight's var is orphaned because light re-uses its VALUE", () => {
      // tokens.js:170 — this back-reference is why --pl-gradient-brand-light is
      // a permanently-unreferenced duplicate (finding A + B2).
      assert.equal(light.gradient.brand, tokens.gradient.brandLight);
    });
  });

  describe("sanity anchors (audit says these ARE consumed)", () => {
    for (const v of LIVE_VARS) {
      it(`${v} is emitted`, () => {
        assert.ok(vars.includes(v), `${v} missing — a live token disappeared`);
      });
    }
  });

  describe("§B shape invariants", () => {
    it("space scale is the integer ladder 1..12 followed by the 0_5/1_5/2_5 half-steps", () => {
      // JS orders integer-like keys first (ascending), so the three half-step
      // keys — plain strings — sort after 12 in insertion order.
      assert.deepEqual(Object.keys(tokens.space), [
        "1", "2", "3", "4", "5", "6", "8", "12", "0_5", "1_5", "2_5",
      ]);
    });

    it("emits the three space half-steps as --pl-space-0_5/1_5/2_5 (2/6/10px)", () => {
      assert.equal(flat["--pl-space-0_5"], "2px");
      assert.equal(flat["--pl-space-1_5"], "6px");
      assert.equal(flat["--pl-space-2_5"], "10px");
    });

    it("does NOT emit a space var for any ruled-out size (3/5/7/9/14px)", () => {
      const spaceValues = Object.entries(flat)
        .filter(([name]) => name.startsWith("--pl-space-"))
        .map(([, v]) => v);
      for (const ruledOut of ["3px", "5px", "7px", "9px", "14px"]) {
        assert.ok(
          !spaceValues.includes(ruledOut),
          `--pl-space-* must not carry the ruled-out value ${ruledOut}`,
        );
      }
    });

    it("every light override maps to a real default token (no light-only orphan var)", () => {
      // Mirrors build.mjs:47-48 — a light key with no dark counterpart would
      // emit `undefined` in the forced-dark block.
      const lightVars = Object.keys(flatten(light, "--pl", {}));
      const orphans = lightVars.filter((k) => !(k in flat));
      assert.deepEqual(orphans, [], `light overrides reference unknown tokens: ${orphans.join(", ")}`);
    });
  });

  describe("§C font-size type scale (--pl-font-size-*)", () => {
    // The theme-invariant scale added under tokens.font.size. Emitted as
    // --pl-font-size-<step>; base anchors on the existing --pl-font-base-size.
    const EXPECTED_SIZE = {
      "--pl-font-size-3xs": "10px",
      "--pl-font-size-2xs": "11px",
      "--pl-font-size-xs": "12px",
      "--pl-font-size-sm": "13px",
      "--pl-font-size-base": "14px",
      "--pl-font-size-lg": "16px",
      "--pl-font-size-xl": "18px",
      "--pl-font-size-display": "28px",
    };

    for (const [name, value] of Object.entries(EXPECTED_SIZE)) {
      it(`emits ${name} = ${value}`, () => {
        assert.equal(flat[name], value, `${name} missing or wrong value`);
      });
    }

    it("kebab keeps the digit-leading steps as -3xs / -2xs (not -3-xs)", () => {
      assert.equal(kebab("3xs"), "3xs");
      assert.equal(kebab("2xs"), "2xs");
      assert.ok(vars.includes("--pl-font-size-3xs"));
      assert.ok(vars.includes("--pl-font-size-2xs"));
    });

    it("size.base stays equal to baseSize (the anchor, not a re-valued token)", () => {
      assert.equal(tokens.font.size.base, tokens.font.baseSize);
      assert.equal(flat["--pl-font-size-base"], flat["--pl-font-base-size"]);
    });

    it("the pre-existing --pl-font-base-size is still 14px (nothing re-valued)", () => {
      assert.equal(flat["--pl-font-base-size"], "14px");
    });

    it("the scale is theme-invariant — no font size lands in `light`", () => {
      assert.ok(!("font" in light), "light must not define font sizes");
      const lightVars = Object.keys(flatten(light, "--pl", {}));
      assert.deepEqual(
        lightVars.filter((v) => v.startsWith("--pl-font-size-")),
        [],
        "font sizes must not be emitted under light",
      );
    });
  });

  describe("§D measure (width) tokens (--pl-measure-*)", () => {
    const EXPECTED_MEASURE = {
      "--pl-measure-narrow": "288px",
      "--pl-measure-base": "480px",
      "--pl-measure-wide": "720px",
    };

    for (const [name, value] of Object.entries(EXPECTED_MEASURE)) {
      it(`emits ${name} = ${value}`, () => {
        assert.equal(flat[name], value, `${name} missing or wrong value`);
      });
    }

    it("emits exactly the three measure steps", () => {
      assert.deepEqual(
        vars.filter((v) => v.startsWith("--pl-measure-")).sort(),
        Object.keys(EXPECTED_MEASURE).sort(),
      );
    });

    it("the scale is theme-invariant — no measure lands in `light`", () => {
      assert.ok(!("measure" in light), "light must not define measure tokens");
      const lightVars = Object.keys(flatten(light, "--pl", {}));
      assert.deepEqual(
        lightVars.filter((v) => v.startsWith("--pl-measure-")),
        [],
        "measure tokens must not be emitted under light",
      );
    });
  });
});
