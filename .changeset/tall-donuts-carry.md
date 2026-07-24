---
"@protolabsai/ui": minor
---

ThemePanel "Copy DTCG" export — serializes the effective theme (base + live overrides, dark and light) as W3C DTCG design-tokens JSON: color tokens grouped under color.brand/accent/surfaces/text/status/borders, radius + border-width under dimension, light-mode values mirrored under a "light" key tagged with `$extensions.mode`.
