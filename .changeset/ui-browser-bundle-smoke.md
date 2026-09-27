---
"@protolabsai/ui": patch
---

Browser bundle: guard the committed `dist/ui.esm.js` with a render smoke test and a drift check.

Adds `ui/src/browser.test.mjs` (node --test + happy-dom): it imports the committed `dist/ui.esm.js` artifact, asserts the built file text carries no bare-specifier imports and inlines no `--pl-color-*` token CSS (plugin-kit.css stays the single styling dependency), mounts `Card`, `Badge` and `Button` via the bundle's own inlined `createRoot`/React with the expected text and `.pl-*` classes, and confirms a `Button` `onClick` fires on a real click. Complements the in-memory build contract in `browser-bundle.test.mjs`. A new root `ui-browser:check` script rebuilds the bundle and fails on any `packages/ui/dist` drift; it is chained into `pnpm ci` next to `plugin-kit:check` and wired as its own step in the required `check` job in `.github/workflows/ci.yml` (PROTO.md updated to match), so a stale committed artifact can never merge. Tests and CI only; no runtime or CSS change.
