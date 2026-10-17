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

/* Regression (#619): the base `.pl-menu__item` clears the UA outline and
   `[data-highlighted]` only swaps the background, so a focused row was effectively
   invisible (~1.1:1 against the row, outline-style:none / box-shadow:none in a real
   browser). The fix adds a `:focus-visible` ring in the DS focus token
   `--pl-color-focus`, inset via a negative outline-offset so it hugs the row's radius
   and survives the menu's overflow clip at the scrolled top/bottom edge. These are
   source-stylesheet checks on the CSS declarations: the ring must be a real outline
   (not just a width while the style is none), use the token (no literal color), and be
   inset (negative offset); the ring rule lives on `:focus-visible`, while the existing
   `[data-highlighted]` hover-fill declaration is retained unchanged (the ring is a
   separate rule, not folded into the fill). They do NOT assert a runtime modality: per
   the DS disposition on protoContent#620, `:focus-visible` is browser-driven and the UA
   may also match it after pointer-induced programmatic focus, so these tests verify the
   declarations, not a keyboard-only / no-pointer-ring guarantee. The one shared
   `.pl-menu__item` rule covers ordinary items, menuitemradio rows and MenuSub triggers.
   Checked in the source stylesheet AND the generated plugin-kit.css so they can't drift. */
describe("menu.css .pl-menu__item :focus-visible ring", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/menu.css", css: readCss("menu.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it("has a :focus-visible rule on the shared .pl-menu__item", () => {
        const body = findRuleBody(css, ".pl-menu__item:focus-visible");
        assert.ok(body, ".pl-menu__item:focus-visible rule not found — a focused row would be invisible");
      });

      it("paints a real outline in the --pl-color-focus token (not outline-style:none)", () => {
        const body = findRuleBody(css, ".pl-menu__item:focus-visible");
        assert.ok(body, ".pl-menu__item:focus-visible rule not found");
        assert.match(
          body,
          /outline:\s*2px\s+solid\s+var\(--pl-color-focus\)/,
          "ring must be a 2px solid outline in the DS focus token — a width alone with style:none renders nothing",
        );
      });

      it("uses the token, never a literal color", () => {
        const body = findRuleBody(css, ".pl-menu__item:focus-visible");
        assert.ok(body, ".pl-menu__item:focus-visible rule not found");
        assert.doesNotMatch(
          body,
          /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/,
          "the focus ring must come from --pl-color-focus, not a hard-coded color",
        );
      });

      it("insets the ring (negative outline-offset) so scrolling/rounded edges don't clip it", () => {
        const body = findRuleBody(css, ".pl-menu__item:focus-visible");
        assert.ok(body, ".pl-menu__item:focus-visible rule not found");
        assert.match(
          body,
          /outline-offset:\s*-\d/,
          "an outset ring gets sheared off at the menu's overflow clip; the ring must be inset",
        );
      });

      it("retains the [data-highlighted] hover-fill declaration unchanged — the ring is a separate :focus-visible rule", () => {
        const highlighted = findRuleBody(css, ".pl-menu__item[data-highlighted]");
        assert.ok(highlighted, ".pl-menu__item[data-highlighted] rule not found");
        assert.match(
          highlighted,
          /^\s*background:\s*var\(--pl-color-bg-hover\);\s*$/,
          "the [data-highlighted] rule must retain only its existing hover-fill declaration, unchanged",
        );
        assert.doesNotMatch(
          highlighted,
          /outline|--pl-color-focus/,
          "the focus ring belongs on the separate :focus-visible rule, not folded into the [data-highlighted] fill",
        );
      });
    });
  }
});
