---
"@protolabsai/ui-css": patch
---

`.pl-btn--danger:hover`: text colour is now `var(--pl-color-fg-on-accent)` instead of `var(--pl-color-bg)`, so the hovered danger button passes WCAG 2.2 SC 1.4.3 in the light theme (4.42:1 → 4.74:1 on `--pl-color-status-error`). Dark theme is unchanged (5.46:1 — the two tokens resolve to the same value there). Background, border and the resting rule are untouched (#687).
