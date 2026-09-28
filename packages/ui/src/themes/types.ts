import type { ThemeMode } from "./base";

export type { ThemeMode };

/** A single-mode preset: CSS-var → value overrides layered on that mode's base.
 *  The shape saved user presets and the `presets` prop still use. */
export type ThemePreset = {
  id: string;
  name: string;
  mode: ThemeMode;
  /** CSS-var → value overrides layered on the base theme. */
  overrides: Record<string, string>;
  /** The theme family the overrides came from — lets the toggle move within it. */
  family?: string;
  /** Tokens edited on top of that family (carried across the toggle). */
  edits?: string[];
};

/** Gallery section a family is listed under. */
export type ThemeFamilyGroup = "protoLabs" | "Classics" | "Moods" | "Brands";

/** A theme family: one look authored for BOTH modes, so the panel's light/dark
 *  toggle moves between the family's own variants instead of layering one mode's
 *  tuned colors over the other mode's base. Each variant is a `--pl-*` override map
 *  on that mode's design-system base (empty = the stock protoLabs values). */
export type ThemeFamily = {
  id: string;
  name: string;
  group: ThemeFamilyGroup;
  /** One line for the gallery tile's tooltip. */
  blurb: string;
  dark: Record<string, string>;
  light: Record<string, string>;
};
