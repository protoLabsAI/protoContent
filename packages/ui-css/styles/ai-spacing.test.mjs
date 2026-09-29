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

      // ── #525/#547 radius + half-step spacing migration ──────────────────────
      it(".pl-message--user bubble keeps its asymmetric shape on radius-lg / radius", () => {
        const body = findRuleBody(css, ".pl-message--user .pl-message__content");
        assert.ok(body, ".pl-message--user .pl-message__content rule not found");
        assert.match(
          body,
          /border-radius:\s*var\(--pl-radius-lg\)\s+var\(--pl-radius-lg\)\s+var\(--pl-radius\)\s+var\(--pl-radius-lg\)/,
          "user bubble should be radius-lg on three corners, radius on the fourth",
        );
        assert.doesNotMatch(body, /border-radius:[^;]*calc\(/,
          "user bubble radius must use tokens, not calc()");
      });

      it("system-message + suggestion pills use --pl-radius-pill (not 100px)", () => {
        const sys = findRuleBody(css, ".pl-message--system .pl-message__content");
        assert.ok(sys, ".pl-message--system .pl-message__content rule not found");
        assert.match(sys, /border-radius:\s*var\(--pl-radius-pill\)/,
          "system message pill should use --pl-radius-pill");
        const sugg = findRuleBody(css, ".pl-suggestion");
        assert.ok(sugg, ".pl-suggestion rule not found");
        assert.match(sugg, /border-radius:\s*var\(--pl-radius-pill\)/,
          "suggestion pill should use --pl-radius-pill");
        for (const b of [sys, sugg]) {
          assert.doesNotMatch(b, /border-radius:\s*100px/, "pill must not use raw 100px");
        }
      });

      it(".pl-prompt uses --pl-radius-lg (was calc(var(--pl-radius) * 2))", () => {
        // Anchor to the top-level `.pl-prompt` rule (selector at line start) — in the
        // flattened bundle a descendant selector (.pl-cmdk-chat .pl-prompt) and the
        // element modifiers (.pl-prompt:focus-within) would otherwise match first.
        const m = css.match(/^\.pl-prompt\s*\{([^}]*)\}/m);
        assert.ok(m, "top-level .pl-prompt rule not found");
        const body = m[1];
        assert.match(body, /border-radius:\s*var\(--pl-radius-lg\)/,
          ".pl-prompt should use --pl-radius-lg (8px)");
        assert.doesNotMatch(body, /border-radius:[^;]*calc\(/,
          ".pl-prompt radius must use the token, not calc()");
      });

      it(".pl-prompt__chip-thumb uses --pl-radius (was 3px)", () => {
        const body = findRuleBody(css, ".pl-prompt__chip-thumb");
        assert.ok(body, ".pl-prompt__chip-thumb rule not found");
        assert.match(body, /border-radius:\s*var\(--pl-radius\)/,
          "chip thumb should snap 3px onto --pl-radius");
      });

      it("half-step spacing tokens replace raw 2/6/10px", () => {
        const toggle = findRuleBody(css, ".pl-reasoning__toggle");
        assert.ok(toggle, ".pl-reasoning__toggle rule not found");
        assert.match(toggle, /gap:\s*var\(--pl-space-1_5\)/,
          "reasoning toggle gap should be --pl-space-1_5 (6px)");
        assert.match(toggle, /padding:\s*var\(--pl-space-2\)\s+var\(--pl-space-2_5\)/,
          "reasoning toggle padding should be --pl-space-2 --pl-space-2_5 (8px 10px)");

        const header = findRuleBody(css, ".pl-code-block__header");
        assert.ok(header, ".pl-code-block__header rule not found");
        assert.match(header, /padding:\s*var\(--pl-space-1_5\)\s+var\(--pl-space-2_5\)/,
          "code-block header padding should be --pl-space-1_5 --pl-space-2_5 (6px 10px)");

        const suggestion = findRuleBody(css, ".pl-suggestion");
        assert.match(suggestion, /gap:\s*var\(--pl-space-1_5\)/,
          "suggestion gap should be --pl-space-1_5 (6px)");
        assert.match(suggestion, /padding:\s*var\(--pl-space-1_5\)\s+var\(--pl-space-3\)/,
          "suggestion padding should be --pl-space-1_5 --pl-space-3 (6px 12px)");
      });
    });
  }
});
