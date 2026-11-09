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

/* DS-503: an opt-in Dialog `height` variant. `--tall` pins min(90dvh, 1000px); `--fill`
   grows the dialog to the same viewport cap as the max-height. Both use `dvh` with a `vh`
   fallback (the fallback line must come first so dvh-capable browsers win the cascade), and
   both hand the body flex-fill + min-height:0 so it scrolls internally. Checked in the source
   partial AND the generated plugin-kit.css so the two can't drift. */
describe("overlays.css Dialog height variants (DS-503)", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/overlays.css", css: readCss("overlays.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-dialog--tall pins min(90dvh, 1000px) with a vh fallback", () => {
        const body = findRuleBody(css, ".pl-dialog--tall");
        assert.ok(body, ".pl-dialog--tall rule not found");
        assert.match(body, /height:\s*min\(90dvh,\s*1000px\)/, "tall must set the dvh height min(90dvh, 1000px)");
        assert.match(body, /height:\s*min\(90vh,\s*1000px\)/, "tall must carry the vh fallback for browsers without dvh");
      });

      it(".pl-dialog--fill grows the dialog to the viewport cap with a vh fallback", () => {
        const body = findRuleBody(css, ".pl-dialog--fill");
        assert.ok(body, ".pl-dialog--fill rule not found");
        assert.match(
          body,
          /height:\s*calc\(100dvh\s*-\s*2\s*\*\s*var\(--pl-space-4\)\)/,
          "fill must grow to the dvh viewport cap",
        );
        assert.match(
          body,
          /height:\s*calc\(100vh\s*-\s*2\s*\*\s*var\(--pl-space-4\)\)/,
          "fill must carry the vh fallback for browsers without dvh",
        );
      });

      it(".pl-dialog__body--fill makes the body a flex column that fills and shrinks", () => {
        const body = findRuleBody(css, ".pl-dialog__body--fill");
        assert.ok(body, ".pl-dialog__body--fill rule not found");
        assert.match(body, /flex:\s*1/, "the fill body must flex to claim leftover height");
        assert.match(body, /min-height:\s*0/, "the fill body must set min-height:0 so it can shrink and scroll");
        assert.match(body, /flex-direction:\s*column/, "the fill body must be a flex column");
      });
    });
  }
});

/* protoAgent#4955: an opt-in Dialog `size="wide"` variant — a near-full-screen width for app
   views. It mirrors `--fill` on the inline axis: `calc(100dvw - 2 * var(--pl-space-4))` with a
   `100vw` fallback line FIRST (so dvw-capable browsers win the cascade), the gutter the same
   `--pl-space-4` token the scrim pads with, and no literal px. Checked in the source partial AND
   the generated plugin-kit.css so the two can't drift. */
describe("overlays.css Dialog wide width variant (protoAgent#4955)", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/overlays.css", css: readCss("overlays.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it(".pl-dialog--wide grows the dialog to the viewport width with a vw fallback", () => {
        const body = findRuleBody(css, ".pl-dialog--wide");
        assert.ok(body, ".pl-dialog--wide rule not found");
        assert.match(
          body,
          /width:\s*calc\(100dvw\s*-\s*2\s*\*\s*var\(--pl-space-4\)\)/,
          "wide must grow to the dvw viewport width less the --pl-space-4 gutter",
        );
        assert.match(
          body,
          /width:\s*calc\(100vw\s*-\s*2\s*\*\s*var\(--pl-space-4\)\)/,
          "wide must carry the vw fallback for browsers without dvw",
        );
      });

      it(".pl-dialog--wide uses the --pl-space-4 token and no literal px", () => {
        const body = findRuleBody(css, ".pl-dialog--wide");
        assert.ok(body, ".pl-dialog--wide rule not found");
        assert.match(body, /var\(--pl-space-4\)/, "wide must gutter with the --pl-space-4 token");
        assert.doesNotMatch(body, /\d+px/, "wide must not hard-code a px length");
      });
    });
  }
});

/* DS-2TN: a host-offset hook for the toast stack. `--pl-toast-offset-top` (default 0) is ADDED to
   the DS top inset on the three top-anchored stacks, alongside the top safe-area inset, so a host
   can push toasts below a fixed header without restyling `.pl-toast-stack`. With the variable unset
   both extra terms are `0px`, so the inset computes to the DS default and rendering is unchanged.
   Bottom-anchored stacks never consume the offset. Checked in the source partial AND the generated
   plugin-kit.css so the two can't drift. */
describe("overlays.css Toast top-offset hook (DS-2TN)", () => {
  const files = [
    { name: "@protolabsai/ui-css/styles/overlays.css", css: readCss("overlays.css") },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: readCss("../../ui/dist/plugin-kit.css") },
  ];

  const TOP = ["top-right", "top-left", "top-center"];
  const BOTTOM = ["bottom-right", "bottom-left", "bottom-center"];

  for (const { name, css } of files) {
    describe(name, () => {
      for (const pos of TOP) {
        it(`[data-position="${pos}"] adds --pl-toast-offset-top (0 default) + safe-area to the --pl-space-4 inset`, () => {
          const body = findRuleBody(css, `.pl-toast-stack[data-position="${pos}"]`);
          assert.ok(body, `.pl-toast-stack[data-position="${pos}"] rule not found`);
          // top is a calc that keeps the existing DS inset (so unset = unchanged)...
          assert.match(body, /top:\s*calc\([^;}]*var\(--pl-space-4\)/, "top must still be built on the --pl-space-4 DS inset");
          // ...adds the host hook, defaulting to 0px so an unset variable is a no-op...
          assert.match(body, /var\(--pl-toast-offset-top,\s*0px\)/, "top must add --pl-toast-offset-top with a 0px default");
          // ...and is safe-area aware (0px fallback off notched viewports).
          assert.match(body, /env\(safe-area-inset-top,\s*0px\)/, "top must add the top safe-area inset with a 0px fallback");
        });
      }

      for (const pos of BOTTOM) {
        it(`[data-position="${pos}"] does not consume the top-offset hook`, () => {
          const body = findRuleBody(css, `.pl-toast-stack[data-position="${pos}"]`);
          assert.ok(body, `.pl-toast-stack[data-position="${pos}"] rule not found`);
          assert.doesNotMatch(body, /--pl-toast-offset-top/, "bottom-anchored stacks must not reference the top offset");
        });
      }
    });
  }
});
