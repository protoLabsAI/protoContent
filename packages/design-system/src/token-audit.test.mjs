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
const EXPECTED_VAR_COUNT = 67;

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
    it("space scale is the non-contiguous ladder 1,2,3,4,5,6,8,12", () => {
      assert.deepEqual(Object.keys(tokens.space), ["1", "2", "3", "4", "5", "6", "8", "12"]);
    });

    it("every light override maps to a real default token (no light-only orphan var)", () => {
      // Mirrors build.mjs:47-48 — a light key with no dark counterpart would
      // emit `undefined` in the forced-dark block.
      const lightVars = Object.keys(flatten(light, "--pl", {}));
      const orphans = lightVars.filter((k) => !(k in flat));
      assert.deepEqual(orphans, [], `light overrides reference unknown tokens: ${orphans.join(", ")}`);
    });
  });
});
