---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

Light-theme warning progress fill (`.pl-progress__fill--warning`) now uses `--pl-color-status-warning-fg`, so it clears WCAG 1.4.11 non-text contrast (3:1) on the progress track (4.82:1 on light `--pl-color-bg-inset`, up from 2.89:1; dark unchanged at 9.96:1). The progress caption now uses `--pl-font-size-xs` instead of a `12px` literal (value-equal). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
