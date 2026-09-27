import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

// Strip /* … */ comments so a selector quoted inside a comment can't shadow the
// real rule: plugin-kit.css carries a DropSelect note mentioning
// `.pl-menu { min-width: 180px }`, which a bare selector match would hit first.
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Extract the body of a CSS rule by selector (simple top-level selector match). */
function findRuleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = stripComments(css).match(new RegExp(escaped + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

/* Regression (#502): a long menu ran off the bottom of the viewport because the
   base `.pl-menu` popover had no height cap — 40+ items rendered at full height and
   the overflow was unreachable. The fix caps `.pl-menu` to the collision-aware space
   Radix measures below/above the trigger (falling back to 60vh when that var is
   absent) and scrolls the rest, with overscroll contained so wheeling to the menu's
   edge doesn't chain-scroll the page behind it. Checked in the source stylesheet AND
   the generated plugin-kit.css so the two can't drift. */
describe("menu.css base .pl-menu height cap", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/menu.css", css: readCss("menu.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-menu caps its height to the Radix available-height (60vh fallback)", () => {
        const body = findRuleBody(css, ".pl-menu");
        assert.ok(body, ".pl-menu rule not found");
        assert.match(
          body,
          /max-height:\s*var\(--radix-dropdown-menu-content-available-height,\s*60vh\)/,
          "a long menu must be capped to the collision-aware available height, else it runs off-viewport",
        );
      });

      it(".pl-menu scrolls its vertical overflow", () => {
        const body = findRuleBody(css, ".pl-menu");
        assert.ok(body, ".pl-menu rule not found");
        assert.match(
          body,
          /overflow-y:\s*auto/,
          "content past the height cap must be reachable by scrolling",
        );
      });

      it(".pl-menu contains overscroll so the wheel doesn't chain to the page", () => {
        const body = findRuleBody(css, ".pl-menu");
        assert.ok(body, ".pl-menu rule not found");
        assert.match(
          body,
          /overscroll-behavior:\s*contain/,
          "scrolling to the menu's edge must not scroll the page behind it",
        );
      });
    });
  }
});
