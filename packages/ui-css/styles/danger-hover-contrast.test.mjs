import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

// Guards #687: `.pl-btn--danger:hover` paints its 13px label on a solid
// --pl-color-status-error fill. With `color: var(--pl-color-bg)` the light theme
// measured 4.42:1 — under the 4.5:1 WCAG 2.2 SC 1.4.3 floor. The label now uses
// --pl-color-fg-on-accent (4.74:1 light, 5.46:1 dark). Tokens only, no literals.

const __dirname = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(__dirname, "primitives.css"), "utf-8");
const pluginKit = readFileSync(
  resolve(__dirname, "../../ui/dist/plugin-kit.css"),
  "utf-8",
);

/** The declarations of the one rule whose selector is exactly `selector`. */
function rule(src, selector) {
  const bare = src.replace(/\/\*[\s\S]*?\*\//g, "");
  const found = [];
  for (const m of bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].trim() !== selector) continue;
    const decls = {};
    for (const chunk of m[2].split(";")) {
      const i = chunk.indexOf(":");
      if (i === -1) continue;
      decls[chunk.slice(0, i).trim()] = chunk.slice(i + 1).trim();
    }
    found.push(decls);
  }
  assert.equal(found.length, 1, `expected exactly one "${selector}" rule`);
  return found[0];
}

const LITERAL_COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\(\s*[\d.]/i;

for (const [name, src] of [
  ["primitives.css", css],
  ["plugin-kit.css (committed bundle)", pluginKit],
]) {
  describe(`${name}: .pl-btn--danger hover contrast (#687)`, () => {
    it("hover text uses --pl-color-fg-on-accent", () => {
      assert.equal(
        rule(src, ".pl-btn--danger:hover").color,
        "var(--pl-color-fg-on-accent)",
      );
    });

    it("hover background and border are unchanged", () => {
      assert.deepEqual(rule(src, ".pl-btn--danger:hover"), {
        background: "var(--pl-color-status-error)",
        "border-color": "var(--pl-color-status-error)",
        color: "var(--pl-color-fg-on-accent)",
      });
    });

    it("resting rule is unchanged", () => {
      assert.deepEqual(rule(src, ".pl-btn--danger"), {
        "border-color":
          "color-mix(in oklch, var(--pl-color-status-error) 60%, transparent)",
        color: "var(--pl-color-status-error)",
      });
    });

    it("neither rule carries a literal colour", () => {
      for (const sel of [".pl-btn--danger", ".pl-btn--danger:hover"]) {
        for (const [prop, value] of Object.entries(rule(src, sel))) {
          assert.doesNotMatch(value, LITERAL_COLOUR, `${sel} { ${prop}: ${value} }`);
        }
      }
    });
  });
}
