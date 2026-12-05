---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

Warning-coloured text now uses `--pl-color-status-warning-fg`, so light-theme warning text clears WCAG AA body-text contrast (SC 1.4.3; 5.50:1 on bg-raised, 5.13:1 on bg — up from 3.30:1 / 3.08:1). Applies to `.pl-badge--warning`, `.pl-changelog__tag--changed` and `.pl-toolcard__status--running`. Non-text uses (the badge/tag border tint, alert borders, dots, icons) stay on `--pl-color-status-warning`. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
