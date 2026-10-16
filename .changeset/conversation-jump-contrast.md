---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

Fill the Conversation jump-to-latest control with the accent color. `.pl-convo__jump` now takes a solid `--pl-color-accent` fill and `--pl-color-fg-on-accent` glyph (accent-hover on hover), swaps its literal box-shadow for `--pl-shadow-popover`, drops the muted grey border for a transparent one that holds the 32px box geometry, and carries an explicit `:focus-visible` ring matching the DS button (`--pl-border-width` solid `--pl-color-fg`, offset `--pl-space-0_5`). Geometry, position, circular shape, the `pl-convo__jump` class, the "Jump to latest" aria-label and scroll behavior are unchanged. Arrow-on-fill contrast clears WCAG 1.4.11 non-text 3:1 in dark and light at rest and hover. The bundled `@protolabsai/ui/dist/plugin-kit.css` is regenerated to match.
