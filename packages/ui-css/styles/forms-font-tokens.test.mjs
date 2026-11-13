import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

// Guards #657: forms.css must carry the type-scale --pl-font-size-* tokens instead
// of the equivalent px literals (11px → 2xs, 12px → xs, 13px → sm). Value-preserving
// only — every swap keeps the computed size. The committed plugin-kit.css bundle is
// checked for sync in scale-tokens.test.mjs; here we only police the source partial.

const __dirname = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(__dirname, "forms.css"), "utf-8");

/** Every `property: value` declaration in a stylesheet, comments stripped. */
function declarations(src) {
  const out = [];
  for (const chunk of src.replace(/\/\*[\s\S]*?\*\//g, "").split(/[;{}]/)) {
    const m = chunk.match(/^\s*([a-z-]+)\s*:\s*([\s\S]+)$/);
    if (m) out.push({ prop: m[1].toLowerCase(), value: m[2].trim() });
  }
  return out;
}

/** font-size declarations whose value is a literal px number (no token). */
function pxFontSizes(src) {
  return declarations(src)
    .filter((d) => d.prop === "font-size")
    .filter((d) => /^-?\d*\.?\d+px$/.test(d.value))
    .map((d) => `font-size: ${d.value}`);
}

describe("forms.css font sizes use --pl-font-size-* tokens (#657)", () => {
  it("has no font-size declaration with a literal px value", () => {
    assert.deepEqual(
      pxFontSizes(css),
      [],
      "font-size must be a --pl-font-size-* token (11px → 2xs, 12px → xs, 13px → sm)",
    );
  });

  it("every font-size resolves to a --pl-font-size-* token", () => {
    const sizes = declarations(css).filter((d) => d.prop === "font-size");
    assert.ok(sizes.length > 0, "expected forms.css to declare font-size");
    for (const d of sizes) {
      assert.match(
        d.value,
        /var\(--pl-font-size-[a-z0-9]+\)/,
        `font-size "${d.value}" should reference a --pl-font-size-* token`,
      );
    }
  });
});
