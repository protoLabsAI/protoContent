---
"@protolabsai/ui": minor
---

**AppShell: rail drag-and-drop + cross-rail** (dnd-kit). Drag a surface icon to reorder within a rail, or drag it across to the other rail. The drag overlay keeps the item's badge/dot. Opt-in + controlled: pass `onRailReorder((next: { left: string[]; right: string[] }) => void)` and the rails become draggable; the host persists the new order. Built on `@dnd-kit/{core,sortable,utilities}` with a 6px pointer activation (clicks still select) + keyboard sensor for a11y.
