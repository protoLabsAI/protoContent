---
"@protolabsai/ui": minor
---

app-shell: `AppShell` gains a **bottom dock** — a third surface dock that's a true peer of the side rails, just horizontal. A centered icon rail in the util bar (`bottomItems` + `activeBottom`, click to open) drives a full-width panel above the pinned util bar (`bottomContent` — one active surface, not tabs). A handle on top of the panel resizes/collapses it on the vertical axis (`bottomHeight`/`onBottomHeightChange`, `bottomCollapsed`/`onBottomCollapse`), mirroring the side divider — opening it pushes the rails + content up while the util bar stays put. Fully drag-and-drop: `RailOrder` gains `bottom`, and the bottom rail is a dnd-kit sortable + droppable, so a rail icon drags in from a side and a bottom icon drags back out. `onSelect`/`onRailContextMenu` widen to include `"bottom"`. Additive — existing consumers are unaffected (the `bottom` array is simply empty).
