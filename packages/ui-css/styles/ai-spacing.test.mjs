import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
// Real token source — the canonical brand values (packages/design-system/src/tokens.js).
// Contrast is computed from these, not from hard-coded hex, so it tracks a token edit.
import { tokens, light, resolveTokenVars } from "@protolabsai/design/tokens";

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

// ── Jump-to-latest accent treatment (operator-requested high-salience exception) ──
// .pl-convo__jump trades its blend-in raised/muted/grey-bordered look for a solid
// accent fill + on-accent glyph + popover elevation, with an explicit DS-parity focus
// ring. Geometry, position, circular shape and the class itself stay put so the TSX and
// consumer hitl.css `.pl-convo__jump` selector keep working. Verified in BOTH the source
// partial and the generated plugin-kit bundle (parity is the "Plugin kit in sync" gate).
describe("ai.css jump-to-latest accent treatment", () => {
  const srcCss = readCss("ai.css");
  const distCss = readCss("../../ui/dist/plugin-kit.css");

  const files = [
    { name: "@protolabsai/ui-css/styles/ai.css", css: srcCss },
    { name: "@protolabsai/ui/dist/plugin-kit.css", css: distCss },
  ];

  for (const { name, css } of files) {
    describe(name, () => {
      it("default fill/glyph use accent + on-accent tokens", () => {
        const body = findRuleBody(css, ".pl-convo__jump");
        assert.ok(body, ".pl-convo__jump rule not found");
        assert.match(body, /background:\s*var\(--pl-color-accent\)/,
          "default fill should be the solid --pl-color-accent");
        assert.match(body, /color:\s*var\(--pl-color-fg-on-accent\)/,
          "glyph should be --pl-color-fg-on-accent");
        // The old look blended with messages — raised bg + muted glyph are gone.
        assert.doesNotMatch(body, /background:\s*var\(--pl-color-bg-raised\)/,
          "raised-bg blend-in fill must be replaced by the accent fill");
        assert.doesNotMatch(body, /color:\s*var\(--pl-color-fg-muted\)/,
          "muted glyph must be replaced by the on-accent glyph");
      });

      it("grey border removed — transparent border preserves box geometry", () => {
        const body = findRuleBody(css, ".pl-convo__jump");
        assert.ok(body, ".pl-convo__jump rule not found");
        assert.match(body, /border:\s*var\(--pl-border-width\)\s+solid\s+transparent/,
          "border should be transparent but keep --pl-border-width so the box stays 32px");
        assert.doesNotMatch(body, /--pl-color-border\b/,
          "no muted grey --pl-color-border on the default control");
      });

      it("uses the popover shadow token (no literal shadow)", () => {
        const body = findRuleBody(css, ".pl-convo__jump");
        assert.ok(body, ".pl-convo__jump rule not found");
        assert.match(body, /box-shadow:\s*var\(--pl-shadow-popover\)/,
          "elevation should use --pl-shadow-popover");
        assert.doesNotMatch(body, /box-shadow:[^;]*rgba/,
          "no hand-rolled rgba() shadow — use the popover token");
      });

      it("hover uses accent-hover fill and retains the on-accent glyph", () => {
        const body = findRuleBody(css, ".pl-convo__jump:hover");
        assert.ok(body, ".pl-convo__jump:hover rule not found");
        assert.match(body, /background:\s*var\(--pl-color-accent-hover\)/,
          "hover fill should be --pl-color-accent-hover");
        assert.match(body, /color:\s*var\(--pl-color-fg-on-accent\)/,
          "hover glyph should stay --pl-color-fg-on-accent");
        assert.doesNotMatch(body, /--pl-color-border/,
          "hover must not reintroduce a grey border");
      });

      it("has an explicit DS-parity keyboard focus ring", () => {
        const body = findRuleBody(css, ".pl-convo__jump:focus-visible");
        assert.ok(body, ".pl-convo__jump:focus-visible rule not found");
        // Matches @protolabsai/design base.css `:where(a, button):focus-visible`.
        assert.match(body, /outline:\s*var\(--pl-border-width\)\s+solid\s+var\(--pl-color-fg\)/,
          "focus ring should be --pl-border-width solid --pl-color-fg (DS button parity)");
        assert.match(body, /outline-offset:\s*var\(--pl-space-0_5\)/,
          "focus ring offset should be --pl-space-0_5 (the base ring's 2px)");
      });

      it("preserves 32px geometry, position and circular shape", () => {
        const body = findRuleBody(css, ".pl-convo__jump");
        assert.ok(body, ".pl-convo__jump rule not found");
        assert.match(body, /width:\s*32px/, "outer width stays 32px");
        assert.match(body, /height:\s*32px/, "outer height stays 32px");
        assert.match(body, /border-radius:\s*50%/, "stays a circle");
        assert.match(body, /position:\s*absolute/, "stays absolutely positioned");
        assert.match(body, /bottom:\s*14px/, "bottom offset unchanged");
        assert.match(body, /left:\s*50%/, "horizontal anchor unchanged");
        assert.match(body, /transform:\s*translateX\(-50%\)/, "centering transform unchanged");
        // Focus ring must not override the circle into a rounded-rect.
        const focus = findRuleBody(css, ".pl-convo__jump:focus-visible");
        assert.ok(focus, ".pl-convo__jump:focus-visible rule not found");
        assert.doesNotMatch(focus, /border-radius/,
          "focus ring inherits the element's 50% radius — no radius override");
      });
    });
  }
});

// ── Arrow/fill contrast — computed from the real token source, not asserted blind ──
// The glyph (on-accent) over the fill (accent / accent-hover) must clear WCAG 1.4.11
// non-text contrast (>= 3:1) in dark + light, default + hover. We read the literal
// values from @protolabsai/design/tokens so a brand/token edit that breaks contrast
// fails HERE. The `expected` numbers are the previously-measured evidence; pinning them
// (± small tolerance) catches token drift in either direction.
describe("ai.css jump-to-latest glyph-on-fill contrast", () => {
  /** Relative luminance of a #rgb / #rrggbb color (WCAG 2.x). */
  function luminance(hex) {
    let h = String(hex).trim().replace(/^#/, "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const chan = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
    const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(chan(0)) + 0.7152 * lin(chan(2)) + 0.0722 * lin(chan(4));
  }
  /** WCAG contrast ratio between two colors. */
  function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
    return (hi + 0.05) / (lo + 0.05);
  }

  const cases = [
    { name: "dark default", theme: "dark", fill: tokens.color.accent, glyph: tokens.color.fgOnAccent, expected: 6.73 },
    { name: "dark hover", theme: "dark", fill: tokens.color.accentHover, glyph: tokens.color.fgOnAccent, expected: 9.24 },
    { name: "light default", theme: "light", fill: light.color.accent, glyph: light.color.fgOnAccent, expected: 4.59 },
    { name: "light hover", theme: "light", fill: light.color.accentHover, glyph: light.color.fgOnAccent, expected: 6.29 },
  ];

  for (const { name, theme, fill, glyph, expected } of cases) {
    it(`${name}: glyph-on-fill clears 3:1 (evidence ≈ ${expected})`, () => {
      // Resolve through the token layer so a var()-defined token still lands on a literal.
      const fillHex = resolveTokenVars(fill, { theme });
      const glyphHex = resolveTokenVars(glyph, { theme });
      const ratio = contrast(fillHex, glyphHex);
      assert.ok(ratio >= 3,
        `${name} arrow/fill contrast ${ratio.toFixed(2)}:1 must clear WCAG 1.4.11 (3:1)`);
      assert.ok(Math.abs(ratio - expected) < 0.05,
        `${name} contrast ${ratio.toFixed(2)} drifted from measured evidence ${expected}`);
    });
  }
});
