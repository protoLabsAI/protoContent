---
"@protolabsai/ui": minor
---

Add **ToolCard** (#187) — the streamed tool-call disclosure primitive. A sticky-collapsible row with a leading icon, name, duration, and a running→done/error status glyph that expands to a host-filled body slot; `nested` holds child cards for a subagent `task` (indented), and a `ToolSection` helper gives the labelled input/result sections a built-in copy affordance. Presentation only — `status`/`name`/`duration` come straight off the host's `ToolCall` wire type, and the per-tool value rendering (calculator equations, fetched-page previews, KV grids …) stays app-side as the body slot. New export `@protolabsai/ui/tool-card`. Ported from the protoAgent console's 52-class `tool-card-*` family; the ~17 generic chrome classes become the DS frame, the ~25 value-renderer classes stay in the console.
