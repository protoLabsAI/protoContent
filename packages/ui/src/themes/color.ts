import { clampRgb, converter, differenceEuclidean, formatRgb, parse, wcagLuminance, type Color, type Rgb } from "culori";

// Measure what the screen shows: an out-of-sRGB value (easy to write in oklch) is
// clipped per channel when painted, so clip it before computing luminance too.
const rgb = converter("rgb");
const toRgb = (c: Color) => clampRgb(rgb(c)) as Rgb;
const toOklch = converter("oklch");

/** WCAG 2.x contrast ratio (1–21) between two culori-readable colors, from
 *  relative luminance: (L_hi + 0.05) / (L_lo + 0.05). A translucent fg is
 *  composited over the bg first, so the ratio describes what the eye sees.
 *  Returns null when either value doesn't parse (e.g. mid-edit in the panel). */
export function contrastRatio(fg: string, bg: string): number | null {
  const f = parse(fg);
  const b = parse(bg);
  if (!f || !b) return null;
  const under = toRgb(b);
  let over = toRgb(f);
  const a = over.alpha ?? 1;
  if (a < 1) {
    over = {
      mode: "rgb",
      r: over.r * a + under.r * (1 - a),
      g: over.g * a + under.g * (1 - a),
      b: over.b * a + under.b * (1 - a),
    };
  }
  const lf = wcagLuminance(over);
  const lb = wcagLuminance(under);
  return (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
}

/** WCAG relative luminance (0–1), or null when the value doesn't parse. */
export function luminance(value: string): number | null {
  const c = parse(value);
  return c ? wcagLuminance(toRgb(c)) : null;
}

/** OKLCH lightness / chroma / hue, or null when the value doesn't parse.
 *  Hue is null for achromatic colors. */
export function oklchOf(value: string): { l: number; c: number; h: number | null } | null {
  const c = parse(value);
  if (!c) return null;
  const o = toOklch(c);
  return { l: o.l ?? 0, c: o.c ?? 0, h: o.h ?? null };
}

/** `value` as an opaque color: a translucent value is painted over `ground` first (both
 *  clipped to sRGB), so a see-through surface is measured as what the eye sees. Opaque
 *  and unparseable values come back unchanged. */
export function composite(value: string, ground: string): string {
  const v = parse(value);
  const g = parse(ground);
  if (!v || !g || (v.alpha ?? 1) >= 1) return value;
  const a = v.alpha ?? 1;
  const top = toRgb(v);
  const under = toRgb(g);
  return formatRgb({
    mode: "rgb",
    r: top.r * a + under.r * (1 - a),
    g: top.g * a + under.g * (1 - a),
    b: top.b * a + under.b * (1 - a),
  });
}

const oklabDistance = differenceEuclidean("oklab");

/** Perceptual distance between two colors as painted (Euclidean in OKLab, ~0–1), or null
 *  when either doesn't parse. Unlike a hue gap, it also separates near-gray colors. */
export function colorDistance(a: string, b: string): number | null {
  const x = parse(a);
  const y = parse(b);
  // Clipped to sRGB first, like luminance: two out-of-gamut colors that paint the same
  // must not pass as distinct.
  return x && y ? oklabDistance(toRgb(x), toRgb(y)) : null;
}

/** A color's alpha (1 when opaque), or null when it doesn't parse. */
export function alphaOf(value: string): number | null {
  const c = parse(value);
  return c ? (c.alpha ?? 1) : null;
}
