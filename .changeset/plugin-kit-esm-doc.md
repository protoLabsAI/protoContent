---
"@protolabsai/ui": patch
---

Fix `plugin-kit.js` usage docs: it ships as an ES module, so the advertised classic `<script src>` + `window.protoPluginView` global path is impossible (a non-module script tag fails to parse the top-level `export`s). Document dynamic `import()` as the no-build pattern; the global stays as a devtools-poking convenience set on module load. Comment-only — no behavior change. (#224)
