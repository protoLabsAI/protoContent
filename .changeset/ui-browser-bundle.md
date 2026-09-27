---
"@protolabsai/ui": minor
---

Add a `@protolabsai/ui/browser` entry point: a single self-contained ESM bundle (`dist/ui.esm.js`) that protoAgent plugin iframe pages can `import` to use the React DS components with no build step. It inlines React, react-dom and a plugin-safe component subset — `createRoot`, `Button`, `Badge`, `Card`, `Tag`, `Input`, `ScrollArea`, `CodeBlock`, `Alert` — with no external bare imports. CSS is not bundled: consumers keep linking `plugin-kit.css`. Built by `scripts/build-browser-bundle.mjs` (now part of `pnpm build`), minified and byte-deterministic.
