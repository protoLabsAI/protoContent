---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

Stop a narrow markdown table column collapsing to one character per line.

`.pl-markdown` sets `overflow-wrap: anywhere`, which is right for prose — it stops a long
URL blowing out a chat bubble — but it **inherits into table cells**, and unlike
`break-word` it participates in min-content sizing: it tells the browser a cell may be one
character wide.

With `table-layout: auto` and `width: 100%`, the auto layout algorithm distributes width by
what each column demands. A column of short ids demanded 1ch, so it was starved while the
prose column took the rest, and `bd-r5g` rendered as "bd / - / r5 / g" — one character per
line, worse the shorter the identifier, which is exactly the column you need to read.

Table cells now re-declare `overflow-wrap: break-word`. Long content still wraps, but
min-content stays at the longest unbreakable token, so a narrow column reserves its own
width. Genuinely wide tables are unaffected — the wrapper's last child already owns
`overflow-x: auto`.

The regenerated `plugin-kit.css` bundle carries the same rule, and a test asserts it in
both, since the bundle is generated and silently drifts.
