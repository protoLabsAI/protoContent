---
"@protolabsai/ui": patch
---

DS consolidation — collapse duplicated CSS onto shared bases (no API/visual change):
- **`.pl-count`** (round numeric pill) replaces the three byte-similar copies `.pl-tab__badge` / `.pl-tabbar__badge` / `.pl-rail__badge` (rail keeps a `.pl-count--rail` position delta). Distinct from `.pl-badge` (a text/label pill).
- **`.pl-iconbtn`** (bare clickable glyph) is the shared base for the close / add / copy / dialog-dismiss / toast-dismiss buttons, each now a size/margin delta instead of a full re-declaration.
- ToolCard's running spinner reuses the shared `pl-spin` keyframe (dropped its duplicate `pl-toolcard-spin`).
