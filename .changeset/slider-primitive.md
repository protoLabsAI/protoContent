---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add a `Slider` (single-thumb range) primitive to `@protolabsai/ui/forms`, built on Radix Slider. Controlled via `value` / `onValueChange` (DS convention), with `min`/`max`/`step`, an optional visible `label` (or `ariaLabel` when there's no visible label), `showValue` readout, `formatValue` (used for the readout and the thumb's `aria-valuetext`), `size` (`"md"` | `"sm"`), plus `disabled`/`className`/`id`/`name`. The thumb is a real `role="slider"` with full keyboard support and a ≥24×24 WCAG 2.5.8 hit target; styled with `.pl-slider*` classes over `--pl-*` tokens.
