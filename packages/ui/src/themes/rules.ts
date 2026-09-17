import { DARK, GRADIENT_VAR, baseFor, type ThemeMode } from "./base";
import { alphaOf, colorDistance, composite, contrastRatio, luminance, oklchOf } from "./color";
import type { ThemeFamily } from "./types";

// The shipping bar for a built-in theme. Every family variant is resolved onto its
// mode's base and must clear all of these — the unit suite runs this over the whole
// registry, so a palette that reads fine to the eye but fails a pair can't merge.
// 4.5 = WCAG AA body text; 3 = large text and non-text UI (WCAG 1.4.11).

/** One violation, with the tokens it involves. A variant is accountable for an
 *  issue only when it overrides at least one of those tokens — a failure made
 *  entirely of base values is the base's debt, reported by `auditThemeVariant(mode, {})`. */
export type ThemeIssue = { message: string; vars: string[] };

const v = (name: string) => `--pl-color-${name}`;

/** [label, fg var, bg var, minimum ratio] */
const TEXT_PAIRS: Array<[string, string, string, number]> = [
  ["fg/bg", v("fg"), v("bg"), 4.5],
  ["fg/raised", v("fg"), v("bg-raised"), 4.5],
  ["fg/subtle", v("fg"), v("bg-subtle"), 4.5],
  ["fg/hover", v("fg"), v("bg-hover"), 4.5],
  ["muted/bg", v("fg-muted"), v("bg"), 4.5],
  ["muted/raised", v("fg-muted"), v("bg-raised"), 4.5],
  ["muted/subtle", v("fg-muted"), v("bg-subtle"), 4.5], // .pl-count, .pl-avatar
  ["muted/inset", v("fg-muted"), v("bg-inset"), 4.5], // .pl-cmdk__kbd, command chips
  ["faint/bg", v("fg-subtle"), v("bg"), 3],
  ["faint/raised", v("fg-subtle"), v("bg-raised"), 3],
  ["onAccent/accent", v("fg-on-accent"), v("accent"), 4.5],
  ["onAccent/accentHover", v("fg-on-accent"), v("accent-hover"), 4.5],
  ["accentFg/bg", v("accent-fg"), v("bg"), 4.5],
  ["accentFg/raised", v("accent-fg"), v("bg-raised"), 4.5],
  ["accent/bg", v("accent"), v("bg"), 3],
  ["focus/bg", v("focus"), v("bg"), 3],
  ["focus/raised", v("focus"), v("bg-raised"), 3],
];
const STATUS = ["success", "warning", "error", "info"] as const;
const SERIES = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => v(`chart-series${i}`));
const SURFACES = ["bg", "bg-raised", "bg-subtle", "bg-hover", "bg-inset"].map(v);
const ACCENT_SET = [v("accent"), v("accent-hover"), v("accent-fg"), v("focus"), v("fg-on-accent")];

/** Minimum hue gap (degrees) between the accent and each status color — unless
 *  they're separated by lightness instead (OKLCH ΔL). Keeps a primary button from
 *  reading as a warning or an error. */
const HUE_GAP = 25;
const L_GAP = 0.12;
/** Minimum OKLab distance between the accent and each status, and between statuses —
 *  the stock themes' closest pairs sit near 0.13. Catches look-alikes the hue rule
 *  can't: near-gray colors (no meaningful hue) and neighbors that differ in hue alone. */
const MIN_DISTANCE = 0.06;
/** Border floors against bg and raised — the stock themes sit at 1.18–1.25 (border)
 *  and 1.60–1.72 (border-strong). Hairlines are decorative, so these guard against a
 *  border that vanishes, not a WCAG ratio. */
const BORDER_MIN = 1.1;
const BORDER_STRONG_MIN = 1.4;
/** Text tiers must stay tiers: fg vs muted, and muted vs faint (subtle), as contrast
 *  ratios between the two text colors. The stock themes sit at ~2.2 and ~1.9; the
 *  official Classics palettes bottom out near 1.4 for fg/muted. */
const TIER_FG_MUTED = 1.4;
const TIER_MUTED_FAINT = 1.3;

const hueGap = (a: number | null, b: number | null) =>
  a == null || b == null ? 360 : Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** Every shipping-bar violation for one mode's override map (empty = passes),
 *  INCLUDING ones inherited from the base. See `auditThemeFamily` for the
 *  accountable subset. `base` defaults to the design system's tokens for `mode`. */
export function auditThemeVariant(
  mode: ThemeMode,
  overrides: Record<string, string>,
  base: Record<string, string> = baseFor(mode),
): ThemeIssue[] {
  const issues: ThemeIssue[] = [];
  const flag = (message: string, vars: string[] = []) => issues.push({ message, vars });
  const t = { ...base, ...overrides };

  // Keys + values
  for (const [k, val] of Object.entries(overrides)) {
    if (k === GRADIENT_VAR) {
      if (!/^linear-gradient\(/.test(val)) flag(`${k} must be a linear-gradient()`);
    } else if (!(k in DARK)) {
      flag(`unknown token ${k}`);
    } else if (k.startsWith("--pl-color-") && oklchOf(val) == null) {
      flag(`${k} is not a parseable color: ${val}`);
    }
  }
  if (issues.length) return issues;

  // Completeness — a partial surface ramp or accent set mixes this theme with the base.
  if (SURFACES.some((k) => k in overrides)) {
    for (const k of SURFACES) if (!(k in overrides)) flag(`surfaces set but ${k} missing`);
  }
  if (ACCENT_SET.some((k) => k in overrides)) {
    for (const k of ACCENT_SET) if (!(k in overrides)) flag(`accent set but ${k} missing`);
    if (!(GRADIENT_VAR in overrides)) flag(`accent set but ${GRADIENT_VAR} missing (the gradient would end on brand indigo)`);
    if (!(v("chart-series1") in overrides)) flag("accent set but chart-series1 missing (series 1 anchors on the accent)");
  }

  // Contrast. Anything painted UNDER text is measured as seen: a translucent surface or
  // accent fill is composited over the page ground first.
  if ((alphaOf(t[v("bg")]) ?? 1) < 1) flag("bg must be opaque", [v("bg")]);
  const under = (k: string) => (k === v("bg") ? t[k] : composite(t[k], t[v("bg")]));
  const ratio = (fg: string, bg: string) => contrastRatio(t[fg], under(bg));
  // A composited background also depends on bg, so bg joins the tokens the issue involves.
  const withGround = (vars: string[], bg: string) =>
    bg !== v("bg") && (alphaOf(t[bg]) ?? 1) < 1 ? [...vars, v("bg")] : vars;
  for (const [label, fg, bg, min] of TEXT_PAIRS) {
    const r = ratio(fg, bg);
    if (r == null || r < min) flag(`${label} ${r?.toFixed(2)} < ${min}`, withGround([fg, bg], bg));
  }
  for (const s of STATUS) {
    for (const surface of ["bg", "bg-raised"]) {
      const r = ratio(v(`status-${s}`), v(surface));
      if (r == null || r < 3) flag(`status-${s}/${surface} ${r?.toFixed(2)} < 3`, withGround([v(`status-${s}`), v(surface)], v(surface)));
    }
  }
  SERIES.forEach((k, i) => {
    const r = ratio(k, v("bg"));
    if (r == null || r < 3) flag(`chart-series${i + 1}/bg ${r?.toFixed(2)} < 3`, [k, v("bg")]);
  });

  // Text tiers: primary, secondary and tertiary text stay visibly distinct.
  const tier = (hi: string, lo: string, min: number, label: string) => {
    const r = contrastRatio(composite(t[hi], t[v("bg")]), composite(t[lo], t[v("bg")]));
    if (r == null || r < min) flag(`${label} tiers ${r?.toFixed(2)} < ${min} (too close to read as separate tiers)`, [hi, lo]);
  };
  tier(v("fg"), v("fg-muted"), TIER_FG_MUTED, "fg/muted");
  tier(v("fg-muted"), v("fg-subtle"), TIER_MUTED_FAINT, "muted/faint");

  // Borders: present, and border-strong reads stronger than border.
  for (const surface of ["bg", "bg-raised"]) {
    const soft = ratio(v("border"), v(surface));
    const strong = ratio(v("border-strong"), v(surface));
    if (soft == null || soft < BORDER_MIN) {
      flag(`border/${surface} ${soft?.toFixed(2)} < ${BORDER_MIN}`, withGround([v("border"), v(surface)], v(surface)));
    }
    if (strong == null || strong < BORDER_STRONG_MIN) {
      flag(`border-strong/${surface} ${strong?.toFixed(2)} < ${BORDER_STRONG_MIN}`, withGround([v("border-strong"), v(surface)], v(surface)));
    }
    if (soft != null && strong != null && strong <= soft) {
      flag(`border-strong/${surface} ${strong.toFixed(2)} is not stronger than border ${soft.toFixed(2)}`, [
        v("border"),
        v("border-strong"),
        v(surface),
      ]);
    }
  }

  // Surface ramp + hover direction (matches the base: dark lifts on hover, light deepens).
  // Compare what's painted: a translucent surface is composited over bg first.
  const L = (k: string) => luminance(under(k)) ?? 0;
  const order = (lo: string, hi: string, message: string) => {
    if (!(L(v(lo)) < L(v(hi)))) flag(message, [v(lo), v(hi)]);
  };
  if (mode === "dark") {
    order("bg-inset", "bg", "dark ramp: bg-inset must be darker than bg");
    order("bg", "bg-raised", "dark ramp: bg-raised must be lighter than bg");
    order("bg-raised", "bg-hover", "dark ramp: bg-hover must be lighter than bg-raised (hover on a card would sink)");
    order("bg", "bg-subtle", "dark ramp: bg-subtle must be lighter than bg");
    order("accent", "accent-hover", "dark: accent-hover must be lighter than accent");
  } else {
    if (!(L(v("bg-raised")) >= L(v("bg")))) flag("light ramp: bg-raised must be at least as light as bg", [v("bg-raised"), v("bg")]);
    order("bg-hover", "bg", "light ramp: bg-hover must be darker than bg");
    order("bg-subtle", "bg", "light ramp: bg-subtle must be darker than bg");
    order("bg-inset", "bg-raised", "light ramp: bg-inset must be darker than bg-raised");
    order("accent-hover", "accent", "light: accent-hover must be darker than accent");
  }

  // Accent vs status: separated by hue or by lightness, and never a look-alike.
  const accent = oklchOf(t[v("accent")])!;
  for (const s of STATUS) {
    const d = colorDistance(t[v("accent")], t[v(`status-${s}`)]) ?? 0;
    if (d < MIN_DISTANCE) flag(`accent is a look-alike of status-${s} (distance ${d.toFixed(3)} < ${MIN_DISTANCE})`, [v("accent"), v(`status-${s}`)]);
  }
  if (accent.c >= 0.05) {
    for (const s of STATUS) {
      const st = oklchOf(t[v(`status-${s}`)])!;
      const gap = hueGap(accent.h, st.h);
      if (gap < HUE_GAP && Math.abs(accent.l - st.l) < L_GAP) {
        flag(`accent collides with status-${s} (hue gap ${gap.toFixed(0)}°, ΔL ${Math.abs(accent.l - st.l).toFixed(2)})`, [
          v("accent"),
          v(`status-${s}`),
        ]);
      }
    }
  }
  // Status colors distinguishable from each other.
  for (let i = 0; i < STATUS.length; i++) {
    for (let j = i + 1; j < STATUS.length; j++) {
      const d = colorDistance(t[v(`status-${STATUS[i]}`)], t[v(`status-${STATUS[j]}`)]) ?? 0;
      if (d < MIN_DISTANCE) {
        flag(`status-${STATUS[i]} and status-${STATUS[j]} are look-alikes (distance ${d.toFixed(3)} < ${MIN_DISTANCE})`, [
          v(`status-${STATUS[i]}`),
          v(`status-${STATUS[j]}`),
        ]);
      }
      const a = oklchOf(t[v(`status-${STATUS[i]}`)])!;
      const b = oklchOf(t[v(`status-${STATUS[j]}`)])!;
      const gap = hueGap(a.h, b.h);
      if (gap < 30 && Math.abs(a.l - b.l) < L_GAP) {
        flag(`status-${STATUS[i]} and status-${STATUS[j]} are too close (hue gap ${gap.toFixed(0)}°)`, [
          v(`status-${STATUS[i]}`),
          v(`status-${STATUS[j]}`),
        ]);
      }
    }
  }
  return issues;
}

/** The accountable violations for a family — both variants plus its metadata.
 *  An issue built only from base tokens the variant doesn't override is skipped:
 *  that's the base's debt, not the family's. `baseOf` defaults to the design system. */
export function auditThemeFamily(family: ThemeFamily, baseOf: (mode: ThemeMode) => Record<string, string> = baseFor): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(family.id)) out.push(`id "${family.id}" must be a kebab-case slug`);
  if (!family.name.trim()) out.push("name is empty");
  if (!family.blurb.trim()) out.push("blurb is empty");
  for (const mode of ["dark", "light"] as const) {
    const overrides = family[mode];
    for (const issue of auditThemeVariant(mode, overrides, baseOf(mode))) {
      const inherited = issue.vars.length > 0 && issue.vars.every((k) => !(k in overrides));
      if (!inherited) out.push(`${mode}: ${issue.message}`);
    }
  }
  return out;
}

