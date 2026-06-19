---
"@protolabsai/ui": minor
---

ai: `Reasoning` gains a `surface` prop (`"inset"` | `"subtle"` | `"raised"`). The block hardcoded `--pl-color-bg-inset` — the darkest surface — which is *below* a raised chat panel, so inline in a stream it read as a recessed hole. The default stays `"inset"` (correct on the page ground); pass `surface="subtle"` (or `"raised"`) to lift it to a quiet "thinking" surface that sits at or above the panel. Implemented via a component-scoped `--pl-color-reasoning-bg` var, so consumers can also set an arbitrary background without overriding the whole rule. (#273)
