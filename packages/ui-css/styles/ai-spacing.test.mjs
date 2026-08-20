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
  const escaped = selector.replace(/\./g, "\\.");
  const pattern = new RegExp(
    escaped + "\\s*\\{([^}]*)\\}",
    "s",
  );
  const m = css.match(pattern);
  return m ? m[1] : null;
}

describe("ai.css interleaved-reasoning spacing", () => {
  const srcCss = readCss("ai.css");
  const distCss = readCss("../../ui/dist/plugin-kit.css");

  const files = [
    { name: "@protolabsai/ui-css/styles/ai.css", css: srcCss },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: distCss },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-message__body uses --pl-space-2 gap token (not px)", () => {
        const body = findRuleBody(css, ".pl-message__body");
        assert.ok(body, ".pl-message__body rule not found");
        assert.match(body, /gap:\s*var\(--pl-space-2\)/,
          "gap should use --pl-space-2 token (8px)");
        assert.doesNotMatch(body, /gap:\s*4px/,
          "gap must not use raw 4px — use the token");
      });

      it(".pl-message--streaming .pl-message__body does not re-specify gap", () => {
        const body = findRuleBody(css, ".pl-message--streaming .pl-message__body");
        if (body) {
          assert.doesNotMatch(body, /\bgap\b/,
            "streaming variant should not override gap");
        }
      });

      it(".pl-reasoning has no self-margin (spacing from container gap)", () => {
        const body = findRuleBody(css, ".pl-reasoning");
        assert.ok(body, ".pl-reasoning rule not found");
        assert.doesNotMatch(body, /\bmargin\b/,
          ".pl-reasoning must not self-margin; spacing is via .pl-message__body gap");
      });
    });
  }
});
