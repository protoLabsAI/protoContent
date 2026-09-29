---
"@protolabsai/ui-css": patch
---

Move the DS's own primitives.css + forms.css literals onto the #525 radius scale and #547 spacing half-steps (value-preserving swaps only). `.pl-count` and the Switch track go from `border-radius: 999px` to `var(--pl-radius-pill)`; `.pl-tag` padding, `.pl-field__label` / `.pl-field__hint` gaps move to `var(--pl-space-1_5)` (6px); the Switch thumb + checkbox tick insets and `.pl-tag__remove`'s negative margin move to `var(--pl-space-0_5)` (2px, negative via `calc(-1 * …)`). Border widths, sizes, outlines and the ruled-out one-offs (5px, 9/11px input padding, the `calc(var(--pl-radius) - 2px)` inset radius) are untouched. `packages/ui/dist/plugin-kit.css` is regenerated so its bundled partials track the tokens (`@protolabsai/ui` moves with it via the `fixed` version group).
