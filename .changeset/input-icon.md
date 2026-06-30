---
"@protolabsai/ui": minor
---

`Input`: add an optional `icon` prop — a leading glyph (e.g. a search icon) shown inside the field's left padding. The input reserves room for it and the wrapper carries the consumer `className` (width/flex), so an icon search box no longer needs a hand-rolled icon + bare-`<input>` wrapper. No change when `icon` is omitted.
