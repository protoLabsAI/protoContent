---
"@protolabsai/ui": minor
---

ui/themes: add a "Brands" gallery group and a built-in `nava` theme family (Nava Benefits — navabenefits.com). Brands are client/partner brand looks; the protoLabs low-chroma rule doesn't bind them, but every contrast and separation check in `rules.ts` still does. Nava paints the brand yellow (`#ffcb5d`) with a teal-green gradient on near-black in dark, and the same yellow darkened on a cool near-white in light; its `warning` is nudged toward orange in both modes so it clears the accent-vs-status-warning shipping bar. It shows up as a tile under a new "Brands" section (last) in `ThemePanel`'s preset gallery.
