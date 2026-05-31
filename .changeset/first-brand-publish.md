---
"@protolabsai/design": minor
"@protolabsai/ui": minor
"@protolabsai/vitepress-theme": minor
---

First registry publish of the brand packages. `@protolabsai/design` (the `--pl-*`
token system, base CSS, Tailwind preset, assets), `@protolabsai/ui` (React
primitives), and `@protolabsai/vitepress-theme` are now installable from npm
(restricted scope, `NPM_TOKEN`) so external repos consume the one brand source
instead of vendoring token CSS. Unblocks the protoWorkstacean rebrand (protoContent#69).
