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

/* #525 radius scale + #547 spacing half-steps (wave D): navigation.css and
   app-shell.css swap their radius/spacing px literals onto the scale tokens
   (value-preserving). The source partials and the flattened plugin-kit.css bundle
   must both carry the token forms. Border widths (border-bottom: 2px), sizes
   (width/height), box-shadow offsets (inset 2px), the additive radius offset
   (calc(var(--pl-radius) + 3px)) and the ruled-out one-offs (3/5/7/9/14px) stay. */

// Layout-spacing properties only — border widths, width/height, box-shadow and
// outline live elsewhere and this wave never touches them.
const SPACING_PROP =
  /^(padding|padding-[a-z]+|margin|margin-[a-z]+|gap|row-gap|column-gap|inset|top|right|bottom|left)$/;

/** Every top-level `prop: value` declaration, comments stripped. */
function declarations(css) {
  const out = [];
  for (const chunk of css.replace(/\/\*[\s\S]*?\*\//g, "").split(/[;{}]/)) {
    const m = chunk.match(/^\s*([a-z-]+)\s*:\s*([\s\S]+)$/);
    if (m) out.push({ prop: m[1].toLowerCase(), value: m[2].trim() });
  }
  return out;
}

/** 2/6/10px still sitting in a spacing declaration (calc() operands excepted). */
function forbiddenSpacing(css) {
  return declarations(css)
    .filter((d) => SPACING_PROP.test(d.prop))
    .filter((d) => /\b(?:2|6|10)px\b/.test(d.value.replace(/calc\([^)]*\)/g, "")))
    .map((d) => `${d.prop}: ${d.value}`);
}

/** Bare radius literals the scale replaces (999/100/4/3/2px) — calc/50%/var fine. */
function forbiddenRadius(css) {
  return declarations(css)
    .filter((d) => d.prop === "border-radius")
    .filter((d) => /^(?:999|100|4|3|2)px$/.test(d.value))
    .map((d) => `border-radius: ${d.value}`);
}

describe("navigation.css + app-shell.css radius/half-step token migration (#525/#547)", () => {
  const sources = {
    "navigation.css": readCss("navigation.css"),
    "app-shell.css": readCss("app-shell.css"),
  };

  for (const [name, css] of Object.entries(sources)) {
    describe(name, () => {
      it("carries no bare radius literal the scale replaces (999/100/4/3/2px)", () => {
        assert.deepEqual(forbiddenRadius(css), [],
          "border-radius must be a --pl-radius* token (calc + 50% circles excepted)");
      });
      it("carries no 2px/6px/10px padding/margin/gap/inset literal", () => {
        assert.deepEqual(forbiddenSpacing(css), [],
          "half-step spacing must use --pl-space-0_5 / -1_5 / -2_5");
      });
    });
  }

  it("navigation.css: tabs/seg/board/tabbar rules use scale tokens", () => {
    const css = sources["navigation.css"];
    assert.match(findRuleBody(css, ".pl-tabs"), /gap:\s*var\(--pl-space-0_5\)/);
    assert.match(findRuleBody(css, ".pl-tabs__select"),
      /padding:\s*var\(--pl-space-1_5\) var\(--pl-space-2_5\)/);
    assert.match(findRuleBody(css, ".pl-seg"),
      /padding:\s*var\(--pl-space-1\) var\(--pl-space-2_5\)/);
    assert.match(findRuleBody(css, ".pl-board-col__head"),
      /padding:\s*var\(--pl-space-2_5\) var\(--pl-space-3\)/);
    const card = findRuleBody(css, ".pl-board-card");
    assert.match(card, /padding:\s*var\(--pl-space-2_5\) var\(--pl-space-3\)/);
    assert.match(card, /gap:\s*var\(--pl-space-1_5\)/);
    assert.match(findRuleBody(css, ".pl-panel-header__kicker"),
      /margin-bottom:\s*var\(--pl-space-0_5\)/);
    assert.match(findRuleBody(css, ".pl-tabbar"), /gap:\s*var\(--pl-space-0_5\)/);
    // Mixed declarations: the target 10px/12px tokenize; the ruled-out 7px stays literal.
    assert.match(findRuleBody(css, ".pl-sidenav__item"),
      /padding:\s*7px var\(--pl-space-2_5\)/);
    assert.match(findRuleBody(css, ".pl-tabbar__tab"),
      /padding:\s*7px var\(--pl-space-2_5\) 7px var\(--pl-space-3\)/);
  });

  it("app-shell.css: rail/mobilenav/grip rules use scale tokens", () => {
    const css = sources["app-shell.css"];
    const rail = findRuleBody(css, ".pl-rail");
    assert.match(rail, /gap:\s*var\(--pl-space-0_5\)/);
    assert.match(rail, /padding:\s*var\(--pl-space-1_5\)/);
    assert.match(findRuleBody(css, ".pl-rail__btn--overlay"),
      /padding:\s*var\(--pl-space-2\) var\(--pl-space-0_5\)/);
    const item = findRuleBody(css, ".pl-mobilenav__list-item");
    assert.match(item, /gap:\s*var\(--pl-space-2_5\)/);
    assert.match(item, /padding:\s*var\(--pl-space-2_5\) var\(--pl-space-2\)/);
    assert.match(findRuleBody(css, ".pl-appshell__bgrip"),
      /border-radius:\s*var\(--pl-radius\)/);
  });

  it("ruled-out and non-spacing literals are left untouched (value-equal swaps only)", () => {
    const nav = sources["navigation.css"];
    assert.match(nav, /border-bottom: 2px solid transparent/); // tab underline — border width
    assert.match(nav, /box-shadow: inset 2px 0 0 var\(--pl-color-accent\)/); // shadow offset
    assert.match(nav, /calc\(var\(--pl-radius\) \+ 3px\)/); // segmented outer radius offset
    assert.match(nav, /padding: 8px 14px/); // .pl-tab — 14px ruled out
    assert.match(nav, /gap: 5px/); // .pl-seg — 5px ruled out
    assert.match(nav, /gap: 9px/); // .pl-sidenav__item — 9px ruled out
    const shell = sources["app-shell.css"];
    assert.match(shell, /gap: 4px/); // .pl-rail--bottom — 4px, not a half-step target
    assert.match(shell, /border-radius: 50%/); // .pl-rail__dot circle
    assert.match(shell, /width: 2px/); // reopen grip — a size, not spacing
  });
});

describe("plugin-kit.css bundle tracks the wave-D tokenized partials", () => {
  const kit = readCss("../../ui/dist/plugin-kit.css");

  it("bundles the tokenized navigation + app-shell declarations, not the old px", () => {
    const head = findRuleBody(kit, ".pl-board-col__head");
    assert.match(head, /padding:\s*var\(--pl-space-2_5\) var\(--pl-space-3\)/);
    assert.doesNotMatch(head, /padding:\s*10px/);
    assert.match(findRuleBody(kit, ".pl-tabs"), /gap:\s*var\(--pl-space-0_5\)/);
    assert.match(findRuleBody(kit, ".pl-panel-header__kicker"),
      /margin-bottom:\s*var\(--pl-space-0_5\)/);
    const rail = findRuleBody(kit, ".pl-rail");
    assert.match(rail, /gap:\s*var\(--pl-space-0_5\)/);
    assert.match(rail, /padding:\s*var\(--pl-space-1_5\)/);
    assert.match(findRuleBody(kit, ".pl-appshell__bgrip"),
      /border-radius:\s*var\(--pl-radius\)/);
  });
});

/* Pinned TabBar item (protoContent ds-tk8.g1): a fixed first tab gets a divider before the
   rest and a --pinned modifier that holds its width and, inside a sortable strip, overrides
   the grab affordance back to a plain pointer. Tokens only — no color or length literals.
   Both the source partial and the flattened plugin-kit bundle must carry the rules. */
describe("navigation.css pinned tab + divider", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/navigation.css", css: readCss("navigation.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-tabbar__divider is a token-driven hairline between the groups", () => {
        const body = findRuleBody(css, ".pl-tabbar__divider");
        assert.ok(body, ".pl-tabbar__divider rule not found");
        assert.match(body, /flex:\s*none/, "the divider never grows or shrinks");
        assert.match(body, /width:\s*var\(--pl-border-width\)/, "width is the border-width token");
        assert.match(body, /align-self:\s*stretch/, "it stretches to the strip height");
        assert.match(body, /margin-block:\s*var\(--pl-space-1_5\)/, "inset vertically via the half-step space token");
        assert.match(body, /background:\s*var\(--pl-color-border\)/, "colored with the border token");
        assert.ok(!/#[0-9a-f]{3,}|rgb/i.test(body), "no hard-coded colors");
        assert.ok(!/\d+px/.test(body), "no hard-coded lengths — tokens only");
      });

      it(".pl-tabbar__tab--pinned holds its width", () => {
        const body = findRuleBody(css, ".pl-tabbar__tab--pinned");
        assert.ok(body, ".pl-tabbar__tab--pinned rule not found");
        assert.match(body, /flex-shrink:\s*0/, "the pinned tab never shrinks away");
      });

      it(".pl-tabbar--sortable .pl-tabbar__tab--pinned does not look draggable", () => {
        const body = findRuleBody(css, ".pl-tabbar--sortable .pl-tabbar__tab--pinned");
        assert.ok(body, "the sortable pinned override rule not found");
        assert.match(body, /cursor:\s*pointer/, "a plain pointer, not grab");
        assert.match(body, /touch-action:\s*auto/, "touch scrolling/selection is not captured for drag");
      });
    });
  }
});
