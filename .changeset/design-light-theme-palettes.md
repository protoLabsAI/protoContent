---
"@protolabsai/design": patch
"@protolabsai/ui": minor
---

Add OS-adaptive light theme and 7 new theme presets.

**@protolabsai/design**: fix two missing tokens — `--pl-space-5` (20px) and `--pl-font-weight-semibold` (600), both were referenced in `splash.css` with no definition.

**@protolabsai/ui**: export `BUILTIN_PRESETS` and expand from 4 to 10 starter themes — Steel, Walnut, Midnight, Rose, Ocean, Stone Light, and Claudia (warm charcoal + coral accent, a tribute to Claude Code desktop). Marketing site and VitePress docs theme now follow OS `prefers-color-scheme` instead of being locked to dark.
