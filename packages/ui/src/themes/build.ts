import { GRADIENT_VAR } from "./base";

/** Role names for a variant's colors — shorter to author and review than raw
 *  `--pl-*` vars. Every field is optional: a variant only carries what it changes,
 *  and anything it omits falls through to the design-system base for its mode. */
export type VariantSpec = Partial<{
  // Surfaces — dark ramp lightens inset < bg < raised < hover < subtle;
  // light ramp puts raised (cards) lightest and hover/subtle below bg.
  bg: string;
  raised: string;
  subtle: string;
  hover: string;
  inset: string;
  overlay: string;
  // Text — primary, secondary, and tertiary (placeholder / disabled).
  fg: string;
  muted: string;
  faint: string;
  // Lines
  border: string;
  borderStrong: string;
  // Interactive accent. `onAccent` is text on an accent fill; `accentFg` is the
  // accent used AS text (links, active labels). `focus` defaults to `accent`.
  accent: string;
  accentHover: string;
  accentFg: string;
  onAccent: string;
  focus: string;
  // Status
  success: string;
  warning: string;
  error: string;
  info: string;
  // Charts — eight categorical series; `axis` defaults to `muted`.
  series: readonly [string, string, string, string, string, string, string, string];
  grid: string;
  axis: string;
  // Brand gradient stops: lead → mid → end (135deg, 0/50/100%).
  gradient: readonly [string, string, string];
}>;

const VARS: Record<string, string> = {
  bg: "--pl-color-bg",
  raised: "--pl-color-bg-raised",
  subtle: "--pl-color-bg-subtle",
  hover: "--pl-color-bg-hover",
  inset: "--pl-color-bg-inset",
  overlay: "--pl-color-overlay",
  fg: "--pl-color-fg",
  muted: "--pl-color-fg-muted",
  faint: "--pl-color-fg-subtle",
  onAccent: "--pl-color-fg-on-accent",
  border: "--pl-color-border",
  borderStrong: "--pl-color-border-strong",
  accent: "--pl-color-accent",
  accentHover: "--pl-color-accent-hover",
  accentFg: "--pl-color-accent-fg",
  focus: "--pl-color-focus",
  success: "--pl-color-status-success",
  warning: "--pl-color-status-warning",
  error: "--pl-color-status-error",
  info: "--pl-color-status-info",
  grid: "--pl-color-chart-grid",
  axis: "--pl-color-chart-axis",
};

/** Expand a role-named spec into the `--pl-*` override map a family variant stores. */
export function variant(spec: VariantSpec): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [role, cssVar] of Object.entries(VARS)) {
    const value = spec[role as keyof VariantSpec];
    if (typeof value === "string") out[cssVar] = value;
  }
  if (spec.accent && !spec.focus) out["--pl-color-focus"] = spec.accent;
  if (spec.muted && !spec.axis) out["--pl-color-chart-axis"] = spec.muted;
  spec.series?.forEach((value, i) => (out[`--pl-color-chart-series${i + 1}`] = value));
  if (spec.gradient) {
    const [lead, mid, end] = spec.gradient;
    out[GRADIENT_VAR] = `linear-gradient(135deg, ${lead} 0%, ${mid} 50%, ${end} 100%)`;
  }
  return out;
}
