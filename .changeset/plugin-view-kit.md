---
"@protolabsai/ui": minor
---

Add the **plugin-view kit** — a no-build DS bundle for protoAgent plugin iframe pages (ADR 0026 console views). New exports: `@protolabsai/ui/plugin-kit.css` (a flattened single stylesheet: the `--pl-*` token defaults + base + every `.pl-*` component, no `@import`) and `@protolabsai/ui/plugin-kit.js` (the correct handshake — applies the console's full `--pl-*` theme bundle to `:root` and captures the bearer token). Replaces the broken bg/accent-only stub that plugins had copy-pasted. Generated via `scripts/build-plugin-kit.mjs`; how-to at `docs/how-to/build-a-plugin-view.md`.
