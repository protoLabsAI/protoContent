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

/* Regression: the segmented strip spilled out of its container instead of
   scrolling. `.pl-tabs--segmented` was an inline-flex with no max-width and no
   overflow handling, so 14 pills rendered 1249px wide inside a 760px container
   — 506px of pills past the edge, unreachable, and painted over whatever sat
   there. The `responsive` collapse is a CONTAINER query, so it never fires for
   content that overflows a wide container. */
describe("navigation.css segmented-tabs overflow", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/navigation.css", css: readCss("navigation.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-tabs--segmented is bounded by its container", () => {
        const body = findRuleBody(css, ".pl-tabs--segmented");
        assert.ok(body, ".pl-tabs--segmented rule not found");
        assert.match(body, /max-width:\s*100%/,
          "segmented strip needs max-width:100% or it grows past its container");
      });

      it(".pl-tabs--segmented scrolls its overflow", () => {
        const body = findRuleBody(css, ".pl-tabs--segmented");
        assert.ok(body, ".pl-tabs--segmented rule not found");
        assert.match(body, /overflow-x:\s*auto/,
          "overflowing pills must be reachable by scrolling, not spill");
      });

      it(".pl-seg keeps its natural width so the strip scrolls", () => {
        const body = findRuleBody(css, ".pl-seg");
        assert.ok(body, ".pl-seg rule not found");
        // Without this the flex default (shrink:1) squeezes the pills to fit and
        // the parent's overflow-x never engages.
        assert.match(body, /flex:\s*none/,
          "pills must not shrink — that defeats the scroll container");
        assert.match(body, /white-space:\s*nowrap/,
          "pill labels must not wrap");
      });
    });
  }
});
