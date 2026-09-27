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

/* Tabs `attached` (protoContent#523 part 1): the strip fuses onto the panel below
   it — a top-radiused raised card bordered on every side but the bottom, and the
   following sibling drops its top border + top radii. Tokens only. Both the source
   partial and the flattened plugin-kit bundle must carry the rules identically. */
describe("navigation.css attached-tabs fused surface", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/navigation.css", css: readCss("navigation.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-tabs--attached is a top-radiused bordered raised card with no bottom border", () => {
        const body = findRuleBody(css, ".pl-tabs--attached");
        assert.ok(body, ".pl-tabs--attached rule not found");
        assert.match(body, /padding:\s*var\(--pl-space-2\)\s+var\(--pl-space-3\)\s+0/,
          "attached strip pads 8px 12px 0 via space tokens");
        assert.match(body, /border:\s*var\(--pl-border-width\)\s+solid\s+var\(--pl-color-border\)/,
          "attached strip is bordered with token width + color");
        assert.match(body, /border-bottom:\s*none/,
          "attached strip drops its bottom border so it fuses to the panel below");
        assert.match(body, /border-radius:\s*var\(--pl-radius\)\s+var\(--pl-radius\)\s+0\s+0/,
          "attached strip rounds only its top corners");
        assert.match(body, /background:\s*var\(--pl-color-bg-raised\)/,
          "attached strip sits on the raised surface token");
      });

      it(".pl-tabs--attached + * strips the following panel's top border + top radii", () => {
        const body = findRuleBody(css, ".pl-tabs--attached + *");
        assert.ok(body, ".pl-tabs--attached + * rule not found");
        assert.match(body, /border-top:\s*none/, "the fused panel loses its top border");
        assert.match(body, /border-top-left-radius:\s*0/, "the fused panel loses its top-left radius");
        assert.match(body, /border-top-right-radius:\s*0/, "the fused panel loses its top-right radius");
      });

      it(".pl-tabs--attached uses only design tokens (no raw colors/lengths)", () => {
        const body = findRuleBody(css, ".pl-tabs--attached");
        assert.ok(body, ".pl-tabs--attached rule not found");
        // No hex/rgb literals, and no px values except the allowed 0s.
        assert.ok(!/#[0-9a-f]{3,}|rgb/i.test(body), "attached strip must not hard-code colors");
        assert.ok(!/\d+px/.test(body), "attached strip must not hard-code lengths — tokens only");
      });
    });
  }
});
