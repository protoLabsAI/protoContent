---
"@protolabsai/design": minor
---

Add `--pl-font-size-*` type scale (3xs..xl = 10..18px).

A theme-invariant type scale so consumers stop inventing their own: `3xs` 10px, `2xs` 11px, `xs` 12px, `sm` 13px, `base` 14px, `lg` 16px, `xl` 18px. Because size doesn't vary by theme, it lives in `tokens.font.size` only (not in `light`), and `size.base` is anchored at 14px to match the existing `--pl-font-base-size` — no existing token is renamed or re-valued.
