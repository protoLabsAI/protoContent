---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

SideNav: add `fit?: "fill" | "content"` (default `"fill"`, unchanged markup). `fit="content"` adds `pl-sidenav-wrap--fit-content`, so the collapsed ghost trigger hugs its label (`flex: 0 1 auto; max-width: 100%`) instead of stretching across a wide header, and still ellipsizes the label when the container is narrower. Tabs is unchanged.
