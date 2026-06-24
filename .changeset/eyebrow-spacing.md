---
"@protolabsai/ui": patch
---

Eyebrow now owns its bottom spacing. Section labels (`Tools`, `Experiments`, `Recent`, hero kickers) were sitting flush against the heading, intro, or table directly below them — the gap was accidental, supplied by whatever followed, and absent wherever content sat right under the eyebrow (e.g. the marketing homepage sections). `.pl-eyebrow` now carries a `margin-bottom`; every element that follows it already sets `margin-top: 0`, so there's no doubling.
