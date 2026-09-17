import tokens from "@protolabsai/design/tokens.json";

// ── Token registry, derived from @protolabsai/design so it stays in sync ────────
// Mirrors the design package's build flatten (kebab + `--pl` prefix) exactly, so
// the var names we write match the ones the tokens.css emits.
const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
function flatten(obj: Record<string, unknown>, prefix: string, acc: Record<string, string>) {
  for (const [k, v] of Object.entries(obj)) {
    const name = `${prefix}-${kebab(k)}`;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flatten(v as Record<string, unknown>, name, acc);
    } else {
      acc[name] = String(v);
    }
  }
  return acc;
}

const T = tokens as {
  color: Record<string, unknown>;
  radius: unknown;
  borderWidth: unknown;
  light?: { color?: Record<string, unknown> };
};

export type ThemeMode = "light" | "dark";

/** Default (dark) values for every editable token, keyed by CSS var. */
export const DARK = flatten({ color: T.color, radius: T.radius, borderWidth: T.borderWidth }, "--pl", {});
/** Light values = dark base with the design package's light overrides layered on. */
export const LIGHT = { ...DARK, ...flatten({ color: T.light?.color ?? {} }, "--pl", {}) };

export const baseFor = (mode: ThemeMode) => (mode === "light" ? LIGHT : DARK);

/** The brand gradient is a theme token too, but it isn't a panel control (it's
 *  built from `var()` stops, not a pickable color) — so it lives outside DARK/LIGHT. */
export const GRADIENT_VAR = "--pl-gradient-brand";
