import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { tokens, light } from "@protolabsai/design/tokens";

// Guards #696 (slice 2): warning-coloured TEXT painted with --pl-color-status-warning
// measured 3.30:1 (bg-raised) / 3.08:1 (bg) in the light theme — under the 4.5:1
// WCAG 2.2 SC 1.4.3 floor for the 11px badge label. Text now uses the text-tone
// --pl-color-status-warning-fg. Non-text uses (the badge/tag border tint) only need
// 3:1 (SC 1.4.11) and stay on --pl-color-status-warning.

const __dirname = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(resolve(__dirname, p), "utf-8");
const pluginKit = read("../../ui/dist/plugin-kit.css");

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

const TEXT = "var(--pl-color-status-warning-fg)";
const BORDER =
  "color-mix(in oklch, var(--pl-color-status-warning) 35%, transparent)";

const CASES = [
  { file: "primitives.css", selector: ".pl-badge--warning", border: BORDER },
  { file: "marketing.css", selector: ".pl-changelog__tag--changed", border: BORDER },
  { file: "tool-card.css", selector: ".pl-toolcard__status--running", border: null },
];

for (const { file, selector, border } of CASES) {
  for (const [name, src] of [
    [file, read(file)],
    ["plugin-kit.css (committed bundle)", pluginKit],
  ]) {
    describe(`${name}: ${selector} warning text contrast (#696)`, () => {
      it("text colour uses --pl-color-status-warning-fg", () => {
        assert.equal(rule(src, selector).color, TEXT);
      });

      if (border) {
        it("border tint stays on the non-text --pl-color-status-warning", () => {
          assert.equal(rule(src, selector)["border-color"], border);
        });
      } else {
        it("declares no border (text-only rule)", () => {
          assert.equal(rule(src, selector)["border-color"], undefined);
        });
      }
    });
  }
}

// ── WCAG contrast of the warning-fg tone against both grounds, both themes ──

const OKLCH_RE = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

/** OKLCH → linear sRGB (Björn Ottosson's matrices), clamped to gamut. */
function oklchToLinearSrgb(value) {
  const m = value.match(OKLCH_RE);
  assert.ok(m, `expected oklch(L C H), got "${value}"`);
  const [l, c, h] = m.slice(1).map(Number);
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  return [
    clamp(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    clamp(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    clamp(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ];
}

function hexToLinearSrgb(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i, `expected #rrggbb, got "${hex}"`);
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
}

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(fgOklch, bgHex) {
  const lf = luminance(oklchToLinearSrgb(fgOklch));
  const lb = luminance(hexToLinearSrgb(bgHex));
  return (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
}

describe("--pl-color-status-warning-fg clears 4.5:1 text contrast (#696)", () => {
  for (const [theme, set] of [
    ["dark", tokens],
    ["light", light],
  ]) {
    for (const ground of ["bgRaised", "bg"]) {
      it(`${theme} warningFg on ${ground} (${set.color[ground]}) ≥ 4.5:1`, () => {
        const ratio = contrast(set.color.status.warningFg, set.color[ground]);
        assert.ok(
          ratio >= 4.5,
          `${theme} warningFg ${set.color.status.warningFg} on ${ground} is ${ratio.toFixed(2)}:1`,
        );
      });
    }
  }

  it("light warning (non-text tone) is below 4.5:1 — why text must not use it", () => {
    assert.ok(contrast(light.color.status.warning, light.color.bgRaised) < 4.5);
  });
});
