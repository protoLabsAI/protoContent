import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { brandGradientCss, brandGradientStops, tokens } from "@protolabsai/design/tokens";

const __dirname = dirname(fileURLToPath(import.meta.url));

/*
 * Guard for the OG/Satori brand boundary.
 *
 * Satori rasterizes inline styles with no cascade and no CSS custom properties,
 * so these renderers can't read `var(--pl-*)` — they have to bake in literal
 * values. That made them the one surface where the design system's
 * single-source guarantee didn't reach, and they drifted: both shipped a
 * pre-lavender `#a78bfa` lead long after the brand moved to `#9b87f2`, so every
 * social preview for protolabs.studio was off-brand.
 *
 * Sourcing the literals from the token module fixes it once. This test is what
 * keeps it fixed — without it the next person to tweak a card types a hex.
 */

const OG_RENDERERS = [
  { name: "opengraph-image.tsx", path: resolve(__dirname, "../opengraph-image.tsx") },
  { name: "_lib/og-card.tsx", path: resolve(__dirname, "./og-card.tsx") },
];

/** Brand hex the renderers must never spell out — current, historical, or adjacent. */
const FORBIDDEN_BRAND_HEX = [
  "#a78bfa", // the legacy violet this test exists to keep out
  "#9b87f2", // current lead — correct value, still must come from the token
  "#b8a6f5",
  "#5b3fc9",
  "#6366f1",
  "#818cf8",
  "#4f46e5",
];

describe("OG renderers source brand color from tokens", () => {
  for (const { name, path } of OG_RENDERERS) {
    describe(name, () => {
      const source = readFileSync(path, "utf-8");

      it("spells out no brand hex literal", () => {
        const found = FORBIDDEN_BRAND_HEX.filter((hex) =>
          source.toLowerCase().includes(hex.toLowerCase()),
        );
        expect(
          found,
          `${name} hard-codes brand hex ${found.join(", ")} — import it from ` +
            "@protolabsai/design/tokens (brandGradientCss / brandGradientStops) instead, " +
            "so a brand change lands in one edit",
        ).toEqual([]);
      });

      it("imports its gradient from the design tokens", () => {
        expect(source).toMatch(/from "@protolabsai\/design\/tokens"/);
      });

      it("declares no linear-gradient with an inline color stop", () => {
        // A literal ramp typed into the file is the exact shape of the original
        // bug, even if the hex happens to be current.
        const inlineRamps = source.match(/linear-gradient\([^`)]*#[0-9a-f]{3,8}/gi) ?? [];
        expect(inlineRamps).toEqual([]);
      });
    });
  }
});

describe("the resolved brand gradient tracks the token", () => {
  it("leads with the brand accent, not the legacy violet", () => {
    expect(brandGradientStops[0]).toBe(tokens.color.accent);
    expect(brandGradientCss).not.toContain("#a78bfa");
  });

  it("resolves every var() reference to a literal Satori can rasterize", () => {
    expect(brandGradientCss).not.toContain("var(");
    expect(brandGradientStops.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the stop order of the token it derives from", () => {
    // The token is authored as accent → indigo-bright → indigo; a reordering
    // here would silently reverse the ramp on every social card.
    expect(brandGradientStops).toEqual([
      tokens.color.accent,
      tokens.color.brand.indigoBright,
      tokens.color.brand.indigo,
    ]);
  });
});
