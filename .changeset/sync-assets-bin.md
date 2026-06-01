---
"@protolabsai/design": minor
---

Add a `protolabs-sync-assets` bin so consuming repos no longer vendor an asset-copy script.

The package's `assets/` is the source of truth for brand marks, but each surface needs the mark in its own served dir (a browser can't load a favicon from `node_modules`). The new bin reads a repo-root `brand-assets.config.json` (found by walking up from cwd) and copies the declared marks into each surface's dir — gitignored generated copies for served dirs, or a committed mirror (map value `"*"`) for GitHub-rendered galleries, guardable in CI with `git diff --exit-code`.

Usage:

```jsonc
// brand-assets.config.json
{ "surfaces": { "docs": { "docs/public": { "favicon.svg": "favicon.svg" } } } }
```

```jsonc
// package.json
"docs:build": "protolabs-sync-assets docs && vitepress build docs"
```
