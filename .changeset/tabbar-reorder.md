---
"@protolabsai/ui": minor
---

`TabBar` gains opt-in drag-to-reorder via a new `onReorder` prop. When set, tabs become draggable (pointer drag, 5px slop so a click still selects) and `onReorder(next)` fires with the reordered items on drop. It coexists with `onClose` / `onRename` / `onAdd`: the close ✕ and a mid-rename tab don't start a drag. Keyboard select (Enter/Space) is preserved; keyboard-driven reordering is a follow-up. Without `onReorder` the strip is byte-for-byte unchanged (no dnd-kit overhead, touch scrolling intact). Built on the dnd-kit already in the DS (same stack as the AppShell rails).
