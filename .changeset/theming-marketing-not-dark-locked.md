---
"@protolabsai/design": patch
"@protolabsai/ui": patch
---

Correct the theming comments that still claimed marketing pins `data-theme="dark"`.

Marketing was dark-locked once, but that was reversed and shipped — the changelog
for the 10-starter-themes release already records "Marketing site and VitePress
docs theme now follow OS `prefers-color-scheme` instead of being locked to dark",
and `apps/payload/src/app/(frontend)/layout.tsx` has shipped a bare `<html lang="en">`
since. The generator comments were never updated to match, so
`@protolabsai/design`'s own emitted `dist/tokens.css` has been telling every reader
to do the opposite of what the brand actually does — as did the flattened
`@protolabsai/ui` `plugin-kit.css` that inlines it.

Both comment sites in `packages/design-system/scripts/build.mjs` (the JSDoc
theme-emission table and the emitted light-mode banner) now say what is true: OS
preference drives light mode on every surface, apps and marketing alike, and the
`[data-theme]` force is for surfaces that ship a theme picker — `applyMode` in
`@protolabsai/ui` `theming.tsx`. `docs/reference/visual-identity.md` is corrected
the same way.

Comments only. `dist/tokens.json` is untouched and `dist/tokens.css` is otherwise
byte-identical — same 67 vars and 33 light overrides, no token values changed.
`plugin-kit.css` is regenerated so the bundle stays in sync.
