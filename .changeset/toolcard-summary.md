---
"@protolabsai/ui": minor
---

ToolCard: add `ToolCardSummary` — a collapsed, expandable chip that folds a run of
settled tool-call cards into one row ("6 tools" / "6 tools · 1 failed") with an aggregate
status glyph. Lets a streaming-tool consumer spotlight the active card and recede
finished work without hand-rolling the collapse. The host decides what's settled; the DS
stays policy-free (same contract as `status`/`icon`).
