---
"@protolabsai/ui": patch
---

RadioCardGroup falls back to a generated `name` (`useId`) when one isn't supplied, so the native radios always share a group — arrow-key navigation and single-select work even without an explicit `name`.
