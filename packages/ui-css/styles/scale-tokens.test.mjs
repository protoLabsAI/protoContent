import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

// Guards the #525 (radius) + #547 (spacing half-step) token swap in the DS's own
// CSS: primitives.css and forms.css must carry the new --pl-radius-* / --pl-space-*
// tokens instead of the equivalent px literals, and the committed plugin-kit.css
// bundle must reflect the same. Value-preserving only — border widths, sizes,
// outline(-offset) and the ruled-out one-offs (5/9/11px) are intentionally left.

const __dirname = dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(resolve(__dirname, rel), "utf-8");

// Properties whose values are layout spacing (padding / margin / gap / inset).
// Border widths, width/height, font-size, outline(-offset), box-shadow and
// text-underline-offset are deliberately NOT here — this wave never touches them.
const SPACING_PROPS = new Set([
  "padding", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left",
  "gap", "row-gap", "column-gap",
  "inset", "top", "right", "bottom", "left",
]);

/** Every `property: value` declaration in a stylesheet, comments stripped. */
function declarations(css) {
  const out = [];
  for (const chunk of css.replace(/\/\*[\s\S]*?\*\//g, "").split(/[;{}]/)) {
    const m = chunk.match(/^\s*([a-z-]+)\s*:\s*([\s\S]+)$/);
    if (m) out.push({ prop: m[1].toLowerCase(), value: m[2].trim() });
  }
  return out;
}

/** Half-step spacing literals (2/6/10px) still sitting in a spacing declaration. */
function forbiddenSpacing(css) {
  return declarations(css)
    .filter((d) => SPACING_PROPS.has(d.prop))
    // calc() operands (e.g. calc(var(--pl-radius) - 2px)) are not spacing literals.
    .filter((d) => /\b(?:2|6|10)px\b/.test(d.value.replace(/calc\([^)]*\)/g, "")))
    .map((d) => `${d.prop}: ${d.value}`);
}

/** Bare radius literals the scale replaces (999/100/4/3/2px) — calc/50%/var are fine. */
function forbiddenRadius(css) {
  return declarations(css)
    .filter((d) => d.prop === "border-radius")
    .filter((d) => /^(?:999|100|4|3|2)px$/.test(d.value))
    .map((d) => `border-radius: ${d.value}`);
}

/** Body of a rule, selected flexibly on whitespace so `.pl-tag` ≠ `.pl-tag__remove`. */
function ruleBody(css, selector) {
  const esc = selector
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  const m = css.match(new RegExp(esc + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

describe("radius + half-step scale tokens — ui-css source", () => {
  const files = {
    "primitives.css": read("primitives.css"),
    "forms.css": read("forms.css"),
  };

  for (const [name, css] of Object.entries(files)) {
    describe(name, () => {
      it("carries no bare radius literal the scale replaces (999/100/4/3/2px)", () => {
        assert.deepEqual(
          forbiddenRadius(css),
          [],
          "border-radius must be a --pl-radius* token (calc + 50% circles excepted)",
        );
      });

      it("carries no 2px/6px/10px padding/margin/gap/inset literal", () => {
        assert.deepEqual(
          forbiddenSpacing(css),
          [],
          "half-step spacing must use --pl-space-0_5 / -1_5 / -2_5",
        );
      });
    });
  }

  it("primitives.css: count pill, tag padding, tag-remove negative margin", () => {
    const css = files["primitives.css"];
    assert.match(ruleBody(css, ".pl-count"), /border-radius:\s*var\(--pl-radius-pill\)/);
    assert.match(ruleBody(css, ".pl-tag"), /padding:\s*0 var\(--pl-space-1_5\)/);
    assert.match(
      ruleBody(css, ".pl-tag__remove"),
      /margin-right:\s*calc\(-1 \* var\(--pl-space-0_5\)\)/,
    );
  });

  it("forms.css: label/hint gaps, switch pill, switch thumb + check inset", () => {
    const css = files["forms.css"];
    assert.match(ruleBody(css, ".pl-field__label"), /margin-bottom:\s*var\(--pl-space-1_5\)/);
    assert.match(ruleBody(css, ".pl-field__hint"), /margin-top:\s*var\(--pl-space-1_5\)/);
    assert.match(ruleBody(css, ".pl-switch__track"), /border-radius:\s*var\(--pl-radius-pill\)/);
    const thumb = ruleBody(css, ".pl-switch__thumb");
    assert.match(thumb, /top:\s*var\(--pl-space-0_5\)/);
    assert.match(thumb, /left:\s*var\(--pl-space-0_5\)/);
    const check = ruleBody(css, ".pl-checkbox__input:checked + .pl-checkbox__box::after");
    assert.match(check, /top:\s*var\(--pl-space-0_5\)/);
  });

  it("leaves ruled-out and non-spacing literals untouched (value-equal swaps only)", () => {
    const p = files["primitives.css"];
    assert.match(p, /padding: 0 5px/); // .pl-count — 5px is a ruled-out one-off
    assert.match(p, /border-left-width: 2px/); // .pl-callout — border width, not spacing
    const f = files["forms.css"];
    assert.match(f, /padding: 9px 11px/); // inputs — 9/11px ruled out
    assert.match(f, /calc\(var\(--pl-radius\) - 2px\)/); // .pl-editable — intentional inset radius
    assert.match(f, /left: 5px/); // checkbox tick — 5px ruled out
  });
});

describe("plugin-kit.css stays in sync with the tokenized partials", () => {
  const kit = read("../../ui/dist/plugin-kit.css");

  it("bundles the tokenized declarations, not the old px literals", () => {
    const count = ruleBody(kit, ".pl-count");
    assert.match(count, /border-radius:\s*var\(--pl-radius-pill\)/);
    assert.doesNotMatch(count, /border-radius:\s*999px/);
    assert.match(ruleBody(kit, ".pl-tag"), /padding:\s*0 var\(--pl-space-1_5\)/);
    assert.match(ruleBody(kit, ".pl-switch__track"), /border-radius:\s*var\(--pl-radius-pill\)/);
    assert.match(ruleBody(kit, ".pl-field__hint"), /margin-top:\s*var\(--pl-space-1_5\)/);
  });
});
