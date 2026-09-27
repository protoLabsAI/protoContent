---
"@protolabsai/design": patch
---

Tailwind preset: text-ui-3xs..text-ui-xl.

The `theme.extend.fontSize` map now exposes the `tokens.font.size` type scale as `ui-3xs`, `ui-2xs`, `ui-xs`, `ui-sm`, `ui-base`, `ui-lg`, `ui-xl` (sourced from `dist/tokens.json`, so `text-ui-sm` etc. resolve to the locked 10..18px steps). The `ui-` prefix is deliberate: it never shadows Tailwind's default `xs`/`sm`/`lg`/`xl`, so existing consumers keep their current sizing. The existing `base` key is unchanged.
