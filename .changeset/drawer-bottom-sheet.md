---
"@protolabsai/ui": minor
---

`Drawer` gains `side="top"` and `side="bottom"` — full-width sheets that slide in
from the top/bottom edge (mobile bottom-sheet), alongside the existing `left`/`right`
columns.

Previously `side` was `left | right` only, so anything wanting a bottom sheet had to
hand-roll the overlay and re-implement the focus trap, Esc/backdrop dismiss, scroll-lock,
and `<body>` portal that `Drawer` already owns.

Also adds a `size` prop — the extent along the slide axis (width for `left`/`right`,
height for `top`/`bottom`), capped by CSS (85dvh) so a sheet never exceeds the viewport.
`width` stays as a deprecated alias for `size` on the horizontal sides.
