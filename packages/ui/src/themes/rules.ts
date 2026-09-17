import { DARK, GRADIENT_VAR, baseFor, type ThemeMode } from "./base";
import { contrastRatio, luminance, oklchOf } from "./color";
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

  // Contrast
  for (const [label, fg, bg, min] of TEXT_PAIRS) {
    const r = contrastRatio(t[fg], t[bg]);
    if (r == null || r < min) flag(`${label} ${r?.toFixed(2)} < ${min}`, [fg, bg]);
  }
  for (const s of STATUS) {
    for (const surface of ["bg", "bg-raised"]) {
      const r = contrastRatio(t[v(`status-${s}`)], t[v(surface)]);
      if (r == null || r < 3) flag(`status-${s}/${surface} ${r?.toFixed(2)} < 3`, [v(`status-${s}`), v(surface)]);
    }
  }
  SERIES.forEach((k, i) => {
    const r = contrastRatio(t[k], t[v("bg")]);
    if (r == null || r < 3) flag(`chart-series${i + 1}/bg ${r?.toFixed(2)} < 3`, [k, v("bg")]);
  });

  // Surface ramp + hover direction (matches the base: dark lifts on hover, light deepens).
  const L = (k: string) => luminance(t[k]) ?? 0;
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

  // Accent vs status: separated by hue or by lightness.
  const accent = oklchOf(t[v("accent")])!;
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
