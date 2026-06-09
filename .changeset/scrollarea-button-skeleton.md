---
"@protolabsai/ui": minor
---

Three more console components from the DS-adoption sweep (#134, #135, #136):

- **`Button`** — promotes `ghost` and `danger` to first-class `variant`s, adds `size` (`sm`/`md`) and `icon` (square icon-only, pair with `aria-label`). Backwards-compatible; `ConfirmDialog` now uses `variant="danger"` instead of a manual class. Closes #135.
- **`Skeleton`** / **`SkeletonGroup`** — shimmering loading placeholder: `Skeleton({ width, height, lines })` (a single bar or stacked text lines) + an optional group wrapper. Token-driven, static fill under `prefers-reduced-motion`. Closes #136.
- **`ScrollArea`** — carries `min-height: 0` (so it scrolls inside flex/grid parents — the classic min-size trap), `overscroll-behavior: contain`, and `scrollbar-gutter: stable`; adds a token `:focus-visible` ring and an optional `ariaLabel` prop that wires `role="region"` + `aria-label` + `tabIndex={0}` together. Closes #134.
