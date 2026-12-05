---
"@protolabsai/design": patch
"@protolabsai/vitepress-theme": patch
"@protolabsai/ui": patch
---

Add `--pl-color-status-warning-fg` (`status.warningFg`), a text-tone warning token that clears WCAG AA body-text contrast (≥4.5:1 on bg and bg-raised). Light: `oklch(0.52 0.11 94)` (5.50:1 on `#ffffff`, 5.13:1 on `#f6f7f9`); dark: `oklch(0.78 0.12 75)` (9.12:1). `--pl-color-status-warning` is unchanged — it stays the non-text accent for dots, borders, and badge tints. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new var.
