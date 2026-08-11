---
"@protolabsai/design": minor
---

Add resolved-value exports for renderers with no CSS-variable layer:
`brandGradientCss`, `brandGradientCssLight`, `brandGradientStops`, plus the
`resolveTokenVars()` / `flatten()` / `kebab()` helpers they are built from.

Server-side image renderers (Satori / `@vercel/og`) rasterize inline styles with
no cascade and no custom properties, so they cannot read `var(--pl-*)` and have
to bake in literal values. That made them the one surface the single-source
guarantee did not reach — and they had already drifted to a pre-lavender
`#a78bfa` lead. These exports derive the literals from the same token objects
the CSS layer uses, so a brand change still lands in one edit.

`flatten()`/`kebab()` move here from `scripts/build.mjs` (the emitted `--pl-*`
vocabulary is a property of the token tree, not of the build script); the build
now imports them. Generated `dist/tokens.css` and `dist/tokens.json` are
byte-identical.
