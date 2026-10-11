// Hand-written declarations for @protolabsai/design/vega (src/vega.js is plain ES2017).
// A Vega-Lite `config` is an open object; we type it loosely rather than depend on
// vega-lite's types, since this package has no runtime dependency on it.

/** A flat `--pl-*` custom-property map, e.g. `{ "--pl-color-bg": "#0a0a0c" }`. */
export type VegaTokenMap = Record<string, string>;

/** A Vega-Lite top-level `config` object. */
export type VegaConfig = Record<string, unknown>;

export interface VegaThemeOptions {
  /** Which DS palette the defaults come from. Defaults to `"dark"`. */
  mode?: "dark" | "light";
}

/**
 * Self-contained core: a flat `--pl-*` token map in, a Vega-Lite `config` out.
 * Designed to be vendored via `buildVegaConfig.toString()` into a sandbox.
 */
export function buildVegaConfig(tok: VegaTokenMap): VegaConfig;

/** `"dark"` | `"light"` from the luminance of `--pl-color-bg`; `"dark"` if unparseable. */
export function vegaTooltipTheme(tok: VegaTokenMap): "dark" | "light";

/**
 * Pure wrapper: DS-token defaults for `mode`, overlaid with the caller's live snapshot,
 * fed through {@link buildVegaConfig}.
 */
export function vegaTheme(tokens?: VegaTokenMap, options?: VegaThemeOptions): VegaConfig;

/** The `--pl-*` token names {@link buildVegaConfig} reads. */
export const VEGA_THEME_TOKENS: readonly string[];
