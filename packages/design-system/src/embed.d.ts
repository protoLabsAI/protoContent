// Hand-written declarations for @protolabsai/design/embed (src/embed.js is plain ES2017).
// The embed handoff ships the host's live `--pl-*` theme into a sandboxed frame as literal
// values; see src/embed.js for the full rationale.

/**
 * A flat `--pl-*` custom-property snapshot, e.g. `{ "--pl-color-bg": "#0a0a0c" }`. May also
 * carry a `"color-scheme"` key (not a custom property, forwarded for native-control theming).
 */
export type ThemeTokenSnapshot = Record<string, string>;

/**
 * Every `--pl-*` token a sandboxed frame needs to mirror the host theme — the full colour
 * palette (chart.* included), the type scale (families, sizes, weights, line heights), and the
 * radius and spacing scales. Generated from the token tree via `flatten()`; frozen and sorted.
 * A superset of the protoAgent artifact shell's THEME_TOKENS.
 */
export const EMBED_TOKENS: readonly string[];

/**
 * Read the host's computed `--pl-*` values off `el` into a flat snapshot. `getComputedStyle` is
 * resolved from `el.ownerDocument.defaultView`, so the module touches no DOM at import time
 * (SSR-safe). Empty values are omitted. A `"color-scheme"` key is added from `el`'s computed
 * `color-scheme`, else the `data-theme` of the nearest `[data-theme]` ancestor, else omitted.
 *
 * @param el     the host element to read the live theme from
 * @param names  which token names to read; defaults to {@link EMBED_TOKENS}
 */
export function themeTokenSnapshot(el: Element, names?: readonly string[]): ThemeTokenSnapshot;

/**
 * Serialise a snapshot to a CSS rule `selector{--pl-x:v;…;color-scheme:…}`. Frame-injection
 * guard: a value containing `<`, `{`, `}` or `;` is dropped (never escaped), and only names
 * matching `/^--pl-[a-z0-9_-]+$/` (underscore included, so the spacing half-steps survive; plus
 * the well-known `color-scheme`) are emitted.
 *
 * @param snapshot  the token snapshot to serialise
 * @param selector  the rule selector; defaults to `":root"`
 */
export function snapshotToCss(snapshot: ThemeTokenSnapshot, selector?: string): string;
