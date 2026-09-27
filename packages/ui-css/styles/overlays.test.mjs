import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const __dirname = dirname(fileURLToPath(import.meta.url));

function readCss(filename) {
  return readFileSync(resolve(__dirname, filename), "utf-8");
}

// Strip /* … */ comments so a selector quoted inside a comment can't shadow the real
// rule (the modifier docstring names the selectors above the rules themselves).
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Extract the body of a CSS rule by selector (simple top-level selector match). */
function findRuleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = stripComments(css).match(new RegExp(escaped + "\\s*\\{([^}]*)\\}", "s"));
  return m ? m[1] : null;
}

/* #523 part 2: an opt-in Dialog body-padding variant. The app-wide default
   `.pl-dialog__body` padding stays untouched (changing it would shift every consumer);
   instead `--roomy` opts into `--pl-space-6` (24px) and `--flush` removes padding.
   Token-only, and checked in the source partial AND the generated plugin-kit.css so the
   two can't drift. */
describe("overlays.css Dialog body padding variants (#523)", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/overlays.css", css: readCss("overlays.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-dialog__body--roomy pads the body with the --pl-space-6 token", () => {
        const body = findRuleBody(css, ".pl-dialog__body--roomy");
        assert.ok(body, ".pl-dialog__body--roomy rule not found");
        assert.match(
          body,
          /padding:\s*var\(--pl-space-6\)/,
          "roomy must use the --pl-space-6 token (24px), not a hard-coded length",
        );
      });

      it(".pl-dialog__body--flush removes the body padding", () => {
        const body = findRuleBody(css, ".pl-dialog__body--flush");
        assert.ok(body, ".pl-dialog__body--flush rule not found");
        assert.match(body, /padding:\s*0/, "flush must zero the body padding");
      });

      it("leaves the default .pl-dialog__body padding at --pl-space-4", () => {
        const body = findRuleBody(css, ".pl-dialog__body");
        assert.ok(body, ".pl-dialog__body rule not found");
        assert.match(
          body,
          /padding:\s*var\(--pl-space-4\)/,
          "the app-wide default must stay --pl-space-4 so existing consumers are unshifted",
        );
      });
    });
  }
});
