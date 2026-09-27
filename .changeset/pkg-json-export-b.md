---
"@protolabsai/ui-css": patch
"@protolabsai/vitepress-theme": patch
---

Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/ui-css/package.json')` and `require('@protolabsai/vitepress-theme/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.
