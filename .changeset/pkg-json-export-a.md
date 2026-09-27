---
"@protolabsai/design": patch
"@protolabsai/ui": patch
---

Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/design/package.json')` and `require('@protolabsai/ui/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.
