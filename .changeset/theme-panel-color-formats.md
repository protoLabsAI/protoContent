---
"@protolabsai/ui": minor
---

`ThemePanel`: **every color token is now pickable, in any format** — not just 6-digit hex. Previously the swatch picker only appeared for hex tokens; `rgba` (borders, overlay) and `oklch` (light-mode status) tokens were text-only.

- All parseable colors get the visual picker; lengths (`radius`, `border-width`) stay text-only.
- A pick is written back in the token's **own format** — `hex` stays hex, `rgb`/`rgba` stays rgb(a) with its **alpha preserved**, `oklch` stays oklch, `hsl`/`oklab` too.
- The text field still accepts any CSS color in any format, so you can convert a token by typing (e.g. drop an `oklch(…)` into a hex token).

Adds `culori` for cross-format parsing/conversion (incl. sRGB↔OKLCH).
