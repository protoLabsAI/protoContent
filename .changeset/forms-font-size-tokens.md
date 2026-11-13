---
"@protolabsai/ui-css": patch
---

forms.css now uses the `--pl-font-size-*` type-scale tokens instead of hardcoded
px literals (`11px` → `--pl-font-size-2xs`, `12px` → `--pl-font-size-xs`,
`13px` → `--pl-font-size-sm`). Computed sizes are unchanged; the regenerated
plugin-kit.css bundle reflects the same swap. `@protolabsai/ui` bumps alongside
via the fixed group.
