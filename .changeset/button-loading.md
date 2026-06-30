---
"@protolabsai/ui": minor
---

`Button`: add a `loading` prop — shows a spinner, disables the button, and sets `aria-busy`. An icon button's glyph is replaced by the spinner; a text button keeps its label with the spinner leading it. Reuses the DS spin animation, with the moving arc tracking the button's text color so it reads on every variant (including `primary:hover`, where the fill inverts). Lets consumers drop hand-rolled `busy ? <Spinner/> : <Icon/>` swaps and their own spin keyframes.
