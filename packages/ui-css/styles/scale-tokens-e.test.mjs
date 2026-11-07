import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

// Spacing declarations touched by the #547 half-step migration: padding/margin
// (and their -* longhands), gap (and row-/column-gap), and the positional insets.
// `border-*` widths are deliberately excluded — the captured prop is the full
// hyphenated name, so `border-left` never equals `left`.
function isSpacingProp(prop) {
  return (
    prop === "padding" ||
    prop.startsWith("padding-") ||
    prop === "margin" ||
    prop.startsWith("margin-") ||
    prop === "gap" ||
    prop === "row-gap" ||
    prop === "column-gap" ||
    prop === "inset" ||
    prop === "top" ||
    prop === "right" ||
    prop === "bottom" ||
    prop === "left"
  );
}

/** Yield [prop, value] for every declaration in a stylesheet (comments stripped). */
function declarations(css) {
  const out = [];
  const re = /([a-z-]+)\s*:\s*([^;{}]+)/g;
  let m;
  while ((m = re.exec(stripComments(css)))) out.push([m[1], m[2].trim()]);
  return out;
}

// This wave (#525 3/3 + #547 · E) is a value-preserving swap of raw literals onto the
// spacing half-steps and the radius scale, across four ui-css partials. It must leave
// NO forbidden literal behind (the acceptance grep), and every swap must be value-equal
// — so we also assert the exact tokens landed where the raw values used to live.
const FILES = ["markdown.css", "menu.css", "tool-card.css", "marketing.css"];

// 2px → --pl-space-0_5, 6px → --pl-space-1_5, 10px → --pl-space-2_5.
const FORBIDDEN_SPACING = /\b(?:2px|6px|10px)\b/;
// #525 snap table: these radius literals must be gone from border-radius.
const FORBIDDEN_RADIUS = /\b(?:2px|3px|4px|100px|999px)\b/;

describe("ui-css #525/#547 · E — literals swapped onto half-step + radius tokens", () => {
  for (const file of FILES) {
    describe(file, () => {
      const decls = declarations(readCss(file));

      it("has no 2px/6px/10px in any padding/margin/gap/inset declaration", () => {
        for (const [prop, value] of decls) {
          if (!isSpacingProp(prop)) continue;
          assert.doesNotMatch(
            value,
            FORBIDDEN_SPACING,
            `${file}: \`${prop}: ${value}\` still carries a raw 2px/6px/10px — ` +
              "swap it onto --pl-space-0_5 / --pl-space-1_5 / --pl-space-2_5",
          );
        }
      });

      it("has no 2px/3px/4px/100px/999px border-radius literal", () => {
        for (const [prop, value] of decls) {
          if (prop !== "border-radius") continue;
          assert.doesNotMatch(
            value,
            FORBIDDEN_RADIUS,
            `${file}: \`border-radius: ${value}\` still carries a raw radius literal`,
          );
        }
      });
    });
  }

  // Value-equal spot checks: the token that replaced each raw literal resolves to the
  // same px in tokens.css (0_5=2, 1_5=6, 2_5=10, space-2=8), so these lock the swap.
  it("markdown.css: chrome clusters + code-block padding use the half-steps", () => {
    const css = readCss("markdown.css");
    // four action clusters (image / table / mermaid / quote): padding 2px → --pl-space-0_5
    assert.equal((css.match(/padding: var\(--pl-space-0_5\);/g) || []).length, 4);
    assert.match(css, /gap: var\(--pl-space-0_5\);/); // code-block-actions gap 2px
    assert.match(css, /right: var\(--pl-space-1_5\);/); // code-block-actions right 6px
    assert.match(css, /padding: 0 76px 0 var\(--pl-space-2_5\);/); // header 10px inset
    assert.match(css, /padding: 5px var\(--pl-space-2_5\);/); // 30rem table cell 10px
  });

  it("menu.css: item + action padding use the half-steps (8px moved to --pl-space-2)", () => {
    const css = readCss("menu.css");
    assert.match(css, /padding: var\(--pl-space-1_5\) var\(--pl-space-2\);/); // item 6px 8px
    assert.match(css, /padding: var\(--pl-space-0_5\);/); // action 2px
  });

  it("tool-card.css: gaps/paddings use the half-steps, ruled-out 9px kept", () => {
    const css = readCss("tool-card.css");
    assert.equal((css.match(/gap: var\(--pl-space-1_5\);/g) || []).length, 2); // group + children 6px
    assert.match(css, /padding: var\(--pl-space-1_5\) 9px;/); // head 6px 9px, 9px ruled-out
    assert.match(css, /padding-right: var\(--pl-space-1_5\);/); // actions 6px
    assert.match(css, /margin-top: var\(--pl-space-1_5\);/); // summary body 6px
    assert.match(css, /padding-left: var\(--pl-space-2_5\);/); // children 10px
  });

  it("marketing.css: changelog spacing uses the half-steps, ruled-out 1px kept", () => {
    const css = readCss("marketing.css");
    assert.match(css, /margin-top: var\(--pl-space-0_5\);/); // dot 2px
    assert.match(css, /padding: var\(--pl-space-0_5\) var\(--pl-space-2\);/); // version 2px 8px
    assert.match(css, /padding: 1px var\(--pl-space-1_5\);/); // latest 1px 6px, 1px ruled-out
    assert.match(css, /gap: var\(--pl-space-1_5\);/); // changes 6px
    assert.match(css, /padding: 0 var\(--pl-space-1_5\);/); // tag 0 6px
  });
});
