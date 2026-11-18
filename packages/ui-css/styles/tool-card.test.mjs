import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(relPath) {
  return readFileSync(resolve(__dirname, relPath), "utf-8");
}

/** Body of a simple (non-nested) CSS rule, matched by selector — first match. */
function findRuleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(escaped + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

/** Brace-balanced bodies of every `@media (prefers-reduced-motion: reduce)` block.
    plugin-kit.css flattens several such blocks, so we can't lean on `[^}]*`. */
function reducedMotionBlocks(css) {
  const bodies = [];
  const opener = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{/g;
  let m;
  while ((m = opener.exec(css))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < css.length && depth > 0; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") depth--;
    }
    bodies.push(css.slice(start, i - 1));
  }
  return bodies;
}

// The source partial AND the generated bundle must carry the same rules, or the
// "Plugin kit in sync" check fails and no-build consumers drift from the partial.
const files = [
  { name: "@protolabsai/ui-css/styles/tool-card.css", css: readCss("tool-card.css") },
  { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
];

/* a11y gap 1: the ToolCard running spinner had no reduced-motion opt-out, unlike
   every other animation this package ships (data.css disables .pl-spinner et al.).
   A script can run up to 8 tool calls at once, so several arcs could spin together.
   The static arc glyph + aria-label="running" still conveys the in-flight state. */
describe("ToolCard spinner respects reduced motion", () => {
  for (const { name, css } of files) {
    describe(name, () => {
      it("stops .pl-toolcard__spin under prefers-reduced-motion: reduce", () => {
        const disablesSpin = reducedMotionBlocks(css).some((body) =>
          /\.pl-toolcard__spin\s*\{\s*animation:\s*none;?\s*\}/.test(body));
        assert.ok(disablesSpin,
          "a @media (prefers-reduced-motion: reduce) block must set .pl-toolcard__spin { animation: none }");
      });

      it("keeps the spin animation as the default (reduced motion is only the opt-out)", () => {
        const body = findRuleBody(css, ".pl-toolcard__spin");
        assert.ok(body, ".pl-toolcard__spin rule not found");
        assert.match(body, /animation:\s*pl-spin\b/,
          "the default .pl-toolcard__spin still animates for users without the preference");
      });
    });
  }
});

/* a11y gap 2: the 10px mono section labels (input/result) used --pl-color-fg-subtle,
   which measures 3.84:1 (dark) / 3.42:1 (light) on --pl-color-bg-raised — below the
   4.5:1 WCAG 2.2 SC 1.4.3 bar for small text. --pl-color-fg-muted clears it
   (7.24:1 / 7.73:1). Tokens only; --pl-color-fg-subtle itself is left untouched. */
describe("ToolCard section label contrast", () => {
  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-toolcard__label uses --pl-color-fg-muted (AA for small text)", () => {
        const body = findRuleBody(css, ".pl-toolcard__label");
        assert.ok(body, ".pl-toolcard__label rule not found");
        assert.match(body, /color:\s*var\(--pl-color-fg-muted\)/,
          "the label must read --pl-color-fg-muted for 4.5:1 contrast");
        assert.doesNotMatch(body, /color:\s*var\(--pl-color-fg-subtle\)/,
          "the failing fg-subtle color must be gone from the label");
      });

      it("uses tokens only — no literal color on the label", () => {
        const body = findRuleBody(css, ".pl-toolcard__label");
        assert.ok(body, ".pl-toolcard__label rule not found");
        assert.doesNotMatch(body, /color:\s*#/,
          "no hex literals — the label color must stay tokenized");
      });

      it("keeps the label's size, case and letter-spacing unchanged", () => {
        const body = findRuleBody(css, ".pl-toolcard__label");
        assert.ok(body, ".pl-toolcard__label rule not found");
        assert.match(body, /font-size:\s*10px/, "label stays 10px");
        assert.match(body, /text-transform:\s*uppercase/, "label stays uppercase");
        assert.match(body, /letter-spacing:\s*0\.04em/, "label keeps its letter-spacing");
      });
    });
  }
});

/* The caret is a non-text decorative graphic (SC 1.4.11, 3:1) — it must stay on
   --pl-color-fg-subtle; only the label moved. Guards against an over-broad swap. */
describe("ToolCard caret is untouched", () => {
  for (const { name, css } of files) {
    it(`${name}: .pl-toolcard__caret keeps --pl-color-fg-subtle`, () => {
      const body = findRuleBody(css, ".pl-toolcard__caret");
      assert.ok(body, ".pl-toolcard__caret rule not found");
      assert.match(body, /color:\s*var\(--pl-color-fg-subtle\)/,
        "the decorative caret deliberately stays on fg-subtle");
    });
  }
});
