import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

/** Extract the body of a CSS rule by selector (simple top-level selector match). */
function findRuleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(escaped + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

/* Regression: an interactive Tr styled :hover but not :focus-visible, so a
   keyboard user got no focus indicator on a clickable row (WCAG 2.4.7). The gap
   pushed the fix onto consumers — protoAgent hand-rolled
   `.memory-injections-row:focus-visible` in its own CSS. */
describe("data.css interactive-row focus", () => {
  const SELECTOR = ".pl-table tbody tr.pl-tr--interactive:focus-visible";
  const files = [
    { name: "@protolabsai/ui-css/styles/data.css", css: readCss("data.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it("interactive rows have a :focus-visible style at all", () => {
        assert.ok(findRuleBody(css, SELECTOR),
          "keyboard focus on an interactive Tr must be visible (WCAG 2.4.7)");
      });

      it("the focus ring is a real indicator, not just a background swap", () => {
        const body = findRuleBody(css, SELECTOR);
        assert.ok(body, `${SELECTOR} rule not found`);
        assert.match(body, /outline:\s*2px solid var\(--pl-color-focus\)/,
          "use the --pl-color-focus ring token, matching the rest of the DS");
        assert.doesNotMatch(body, /outline:\s*none/,
          "must not suppress the outline");
      });

      it("the ring is inset so it does not overlap adjacent rows", () => {
        const body = findRuleBody(css, SELECTOR);
        assert.ok(body, `${SELECTOR} rule not found`);
        // Rows are contiguous under border-collapse, so an outward offset would
        // paint the ring on top of the neighbouring row.
        assert.match(body, /outline-offset:\s*-\d/,
          "outline-offset must be negative on a contiguous table row");
      });

      it("hover styling is still present (focus is additive, not a swap)", () => {
        assert.ok(findRuleBody(css, ".pl-table tbody tr.pl-tr--interactive:hover"),
          "the :hover rule must survive alongside :focus-visible");
      });
    });
  }
});

/* #525/#547: the fully-rounded progress track moved off the 999px literal onto the
   --pl-radius-pill token (value-equal — the token IS 999px). Checked in the source
   partial AND the generated plugin-kit.css so the two can't drift. */
describe("data.css progress track radius (#525)", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/data.css", css: readCss("data.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it("the progress track uses the --pl-radius-pill token", () => {
        const body = findRuleBody(css, ".pl-progress__track");
        assert.ok(body, ".pl-progress__track rule not found");
        assert.match(body, /border-radius:\s*var\(--pl-radius-pill\)/,
          "the pill track must read --pl-radius-pill, not a 999px literal");
        assert.doesNotMatch(body, /border-radius:\s*999px/,
          "the 999px literal must be gone");
      });
    });
  }
});
