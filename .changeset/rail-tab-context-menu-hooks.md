---
"@protolabsai/ui": minor
---

`AppShell` + `TabBar`: expose context-menu hooks for the surrounding chrome, not just items.

- **`AppShell.onRailBackgroundContextMenu(side, e)`** — fires on a right-click of *empty* rail space (e.g. a "restore hidden views" menu). Only fires when the click misses a `.pl-rail__btn`, so it never overlaps the per-item `onRailContextMenu`. Wired on both the static and sortable rails.
- **`TabBar.onTabContextMenu(id, e)`** — a per-tab right-click callback, id-addressed so consumers don't have to sniff DOM order to recover which tab was clicked.

Both are additive/optional — no change for current consumers. Lets the protoAgent operator console (ADR 0036) drop its `pl-*`-classname event-delegation + sibling-index workaround. Closes #340.
