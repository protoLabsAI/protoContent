import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

// Strip /* … */ comments so a selector quoted inside a comment can't shadow the real
// rule (the modifier docstrings name the selectors above the rules themselves).
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Extract the body of a CSS rule by selector (simple top-level selector match). */
function findRuleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = stripComments(css).match(new RegExp(escaped + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

/** Byte offset of a selector's rule (comments stripped) — for source-order assertions. */
function ruleIndex(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = stripComments(css).match(new RegExp(escaped + "\\s*\\{", "s"));
  return m ? m.index : -1;
}

// DS-214: presentation seams for protoAgent's desktop launcher fork. `align="center"` and
// `scrim={false}` become first-class `.pl-cmdk-overlay--center` / `.pl-cmdk-overlay--no-scrim`
// classes (ordered AFTER the base .pl-cmdk-overlay so a host wins without !important), and the
// results list caps/floors its height from `--pl-cmdk-list-max-height` / `--pl-cmdk-list-min-height`
// (unset → today's max 340px, no floor). Checked in the source partial AND the generated
// plugin-kit.css so the two can't drift.
const FILES = [
  { name: "@protolabsai/ui-css/styles/command-palette.css", css: readCss("command-palette.css") },
  { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
];

describe("command-palette.css list height hooks (DS-214)", () => {
  for (const { name, css } of FILES) {
    describe(name, () => {
      it("caps the list from --pl-cmdk-list-max-height, defaulting to today's 340px", () => {
        const body = findRuleBody(css, ".pl-cmdk-commands__list");
        assert.ok(body, ".pl-cmdk-commands__list rule not found");
        assert.match(
          body,
          /max-height:\s*var\(--pl-cmdk-list-max-height,\s*340px\)/,
          "max-height must read the hook with a 340px fallback (unchanged default)",
        );
      });

      it("floors the list from --pl-cmdk-list-min-height, defaulting to auto (no floor)", () => {
        const body = findRuleBody(css, ".pl-cmdk-commands__list");
        assert.ok(body, ".pl-cmdk-commands__list rule not found");
        assert.match(
          body,
          /min-height:\s*var\(--pl-cmdk-list-min-height,\s*auto\)/,
          "min-height must read the hook with an `auto` fallback so an unset var is a no-op",
        );
      });

      it("keeps the fullscreen list uncapped (its own max-height:none still wins)", () => {
        const body = findRuleBody(css, ".pl-cmdk__panel--fullscreen .pl-cmdk-commands__list");
        assert.ok(body, "fullscreen list override not found");
        assert.match(body, /max-height:\s*none/, "fullscreen must still uncap the list");
      });
    });
  }
});

describe("command-palette.css overlay align + scrim variants (DS-214)", () => {
  for (const { name, css } of FILES) {
    describe(name, () => {
      it(".pl-cmdk-overlay--center vertically centers with symmetric top padding", () => {
        const body = findRuleBody(css, ".pl-cmdk-overlay--center");
        assert.ok(body, ".pl-cmdk-overlay--center rule not found");
        assert.match(body, /align-items:\s*center/, "center must re-center the flex overlay");
        assert.match(
          body,
          /padding-top:\s*var\(--pl-space-4\)/,
          "center must reset the base 12vh top offset back to the symmetric token padding",
        );
      });

      it(".pl-cmdk-overlay--no-scrim makes the overlay transparent", () => {
        const body = findRuleBody(css, ".pl-cmdk-overlay--no-scrim");
        assert.ok(body, ".pl-cmdk-overlay--no-scrim rule not found");
        assert.match(body, /background:\s*transparent/, "no-scrim must drop the dimming background");
      });

      it("keeps the top-anchored, dimmed default on the base .pl-cmdk-overlay", () => {
        const body = findRuleBody(css, ".pl-cmdk-overlay");
        assert.ok(body, ".pl-cmdk-overlay rule not found");
        assert.match(body, /align-items:\s*flex-start/, "the default stays top-anchored");
        assert.match(body, /padding-top:\s*12vh/, "the default keeps the 12vh top offset");
      });

      it("orders the variants after the base overlay so a host wins on source order (no !important)", () => {
        // Equal specificity (one class each) → the later rule wins. Prove ordering so the
        // 'no !important needed' guarantee can't silently regress by a reshuffle.
        const base = ruleIndex(css, ".pl-cmdk-overlay");
        const center = ruleIndex(css, ".pl-cmdk-overlay--center");
        const noScrim = ruleIndex(css, ".pl-cmdk-overlay--no-scrim");
        assert.ok(base >= 0 && center > base, "--center must be declared after .pl-cmdk-overlay");
        assert.ok(noScrim > base, "--no-scrim must be declared after .pl-cmdk-overlay");
        // And neither leans on !important to win.
        assert.doesNotMatch(findRuleBody(css, ".pl-cmdk-overlay--center"), /!important/, "no !important on --center");
        assert.doesNotMatch(findRuleBody(css, ".pl-cmdk-overlay--no-scrim"), /!important/, "no !important on --no-scrim");
      });
    });
  }
});

/* #525/#547: the fully-rounded key hint (the source/per-row chip pill) moved off the
   999px literal onto the --pl-radius-pill token (value-equal). Checked in the source
   partial AND the generated plugin-kit.css so the two can't drift. */
describe("command-palette.css key-hint radius (#525)", () => {
  for (const { name, css } of FILES) {
    describe(name, () => {
      it("the key hint uses the --pl-radius-pill token", () => {
        const body = findRuleBody(css, ".pl-cmdk-commands__chip");
        assert.ok(body, ".pl-cmdk-commands__chip rule not found");
        assert.match(body, /border-radius:\s*var\(--pl-radius-pill\)/,
          "the pill chip must read --pl-radius-pill, not a 999px literal");
        assert.doesNotMatch(body, /border-radius:\s*999px/,
          "the 999px literal must be gone");
      });
    });
  }
});


describe("header source chip retains shared chip chrome (#503)", () => {
  for (const { name, css } of FILES) {
    it(name, () => {
      const rule = [...stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .find(([, selectors]) => selectors.split(",").some(selector => selector.trim() === ".pl-cmdk__source"));
      assert.ok(rule, "header source chip rule exists");
      assert.ok(rule[1].split(",").some(selector => selector.trim() === ".pl-cmdk-commands__chip"),
        "header and row chips share one full rule");
      assert.match(rule[2], /padding:\s*1px var\(--pl-space-1_5\)/);
      assert.match(rule[2], /border:\s*var\(--pl-border-width\) solid var\(--pl-color-border\)/);
      assert.match(rule[2], /border-radius:\s*var\(--pl-radius-pill\)/);
    });
  }
});
