---
"@protolabsai/design": minor
---

Add `@protolabsai/design/embed` — the base layer for handing the host theme into a sandboxed frame as literal values. `EMBED_TOKENS` is the frozen, sorted list of `--pl-*` names (colour palette, type scale, radius and spacing scales, chart.* included) generated from the token tree via `flatten()` — a superset of the protoAgent artifact shell's hand-rolled `THEME_TOKENS`. `themeTokenSnapshot(el, names)` reads the live computed values off an element via `el.ownerDocument.defaultView` (no DOM at import time, SSR-safe), omitting empties and adding a `color-scheme` key. `snapshotToCss(snapshot, selector)` serialises a snapshot to a CSS rule, dropping any value containing `<`, `{`, `}` or `;` and any name that isn't a well-formed `--pl-*` custom property (frame-injection guard).
