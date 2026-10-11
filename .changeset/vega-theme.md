---
"@protolabsai/design": minor
---

Add `@protolabsai/design/vega` — a pure Vega-Lite chart theme derived from the DS tokens. `vegaTheme(snapshot, { mode })` returns a Vega-Lite `config`; `vegaTooltipTheme(snapshot)` picks the tooltip's dark/light skin from the ground's luminance (no DOM); `buildVegaConfig(tok)` is the self-contained core a CSP-locked sandbox can vendor via `toString()`; `VEGA_THEME_TOKENS` lists the `--pl-*` names it reads. Sequential/diverging ramps are emitted as sRGB hex so Vega's d3-color interpolator can read them.
