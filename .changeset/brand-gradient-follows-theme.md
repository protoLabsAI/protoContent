---
"@protolabsai/design": patch
---

Brand gradient tokens (`gradient.brand` / `gradient.brandLight`) now derive from the `--pl-color-*` CSS variables instead of literal hex, so the splash/bumper wordmark and any brand-gradient surface follow the active theme (including agent-set accent themes) rather than staying locked to the default palette.