---
"@protolabsai/ui": patch
---

ThemePanel: fill the container instead of self-constraining. Dropped the panel's `max-width: 440px` and the groups' fixed `max-height: 460px` — the root now fills its container (`height: 100%`) and the token list flexes to take the remaining space and scrolls within it. The host sizes the panel now (wrap it in a sized box to constrain), matching the rest of the DS where components fill and the host bounds.
