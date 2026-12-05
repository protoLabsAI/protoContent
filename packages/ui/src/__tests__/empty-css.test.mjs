// CSS contract for the Empty state (.pl-empty*) — Refs protoContent#673.
// Reads the ui-css primitives partial (source of truth) and the committed
// no-build plugin kit (generated from it) and asserts that:
//   - .pl-empty / __title / __desc use type-scale + spacing tokens, with no px
//     font-size literals and no `1rem` padding;
//   - the start-aligned .pl-empty--start modifier exists, uses tokens only, and
//     is declared after .pl-empty--slotted so it wins when both are present.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const FILES = {
  "ui-css/styles/primitives.css": resolve(__dirname, "../../../ui-css/styles/primitives.css"),
  "ui/dist/plugin-kit.css": resolve(__dirname, "../../dist/plugin-kit.css"),
};

/** Strip comments, then return every top-level rule as { selector, body, index }. */
function parseRules(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) {
    rules.push({ selector: m[1].trim(), body: m[2], index: m.index });
  }
  return rules;
}

/** Parse a declaration block into a Map of property → value. */
function decls(body) {
  const map = new Map();
  for (const part of body.split(";")) {
    const i = part.indexOf(":");
    if (i === -1) continue;
    map.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
  }
  return map;
}

function findRule(rules, selector) {
  const matches = rules.filter((r) => r.selector === selector);
  assert.equal(matches.length, 1, `expected exactly one \`${selector}\` rule, found ${matches.length}`);
  return matches[0];
}

for (const [label, path] of Object.entries(FILES)) {
  const css = readFileSync(path, "utf8");
  const rules = parseRules(css);
  const emptyRules = rules.filter((r) => /\.pl-empty\b/.test(r.selector));

  describe(`Empty CSS — ${label}`, () => {
    it("has .pl-empty* rules", () => {
      assert.ok(emptyRules.length > 0, "no .pl-empty* rules found");
    });

    it("no .pl-empty* rule has a px font-size literal or a 1rem padding", () => {
      for (const r of emptyRules) {
        const d = decls(r.body);
        for (const [prop, value] of d) {
          if (prop === "font-size") {
            assert.doesNotMatch(value, /\d+(\.\d+)?px/, `${r.selector} font-size is a px literal: ${value}`);
          }
          if (prop.startsWith("padding")) {
            assert.doesNotMatch(value, /\b1rem\b/, `${r.selector} ${prop} uses 1rem: ${value}`);
          }
        }
      }
    });

    it(".pl-empty uses --pl-font-size-sm and --pl-space-4", () => {
      const d = decls(findRule(rules, ".pl-empty").body);
      assert.equal(d.get("font-size"), "var(--pl-font-size-sm)");
      assert.equal(d.get("padding"), "var(--pl-space-4) 0");
    });

    it(".pl-empty__title uses --pl-font-size-base", () => {
      const d = decls(findRule(rules, ".pl-empty__title").body);
      assert.equal(d.get("font-size"), "var(--pl-font-size-base)");
    });

    it(".pl-empty__desc uses --pl-font-size-sm", () => {
      const d = decls(findRule(rules, ".pl-empty__desc").body);
      assert.equal(d.get("font-size"), "var(--pl-font-size-sm)");
    });

    it(".pl-empty--slotted stays centred", () => {
      const d = decls(findRule(rules, ".pl-empty--slotted").body);
      assert.equal(d.get("align-items"), "center");
      assert.equal(d.get("text-align"), "center");
      assert.equal(d.get("padding"), "var(--pl-space-6) var(--pl-space-4)");
    });

    it(".pl-empty--start is start-aligned and token-only", () => {
      const d = decls(findRule(rules, ".pl-empty--start").body);
      assert.equal(d.get("align-items"), "flex-start");
      assert.equal(d.get("text-align"), "start");
      assert.equal(d.get("padding-block"), "var(--pl-space-4)");
      for (const [prop, value] of d) {
        assert.doesNotMatch(value, /\d(px|rem|em)\b/, `.pl-empty--start ${prop} has a literal: ${value}`);
      }
    });

    it(".pl-empty--start is declared after .pl-empty--slotted (wins at equal specificity)", () => {
      const slotted = findRule(rules, ".pl-empty--slotted");
      const start = findRule(rules, ".pl-empty--start");
      assert.ok(
        start.index > slotted.index,
        ".pl-empty--start must come after .pl-empty--slotted so it overrides it",
      );
    });
  });
}
