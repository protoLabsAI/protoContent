---
"@protolabsai/ui": patch
---

Fix AppShell sortable rail click mis-targeting: dnd-kit's residual identity transform (`translate3d(0,0,0)`) no longer creates a stacking context on idle rail buttons, so clicking a mid-rail item activates that item instead of the one above it. Drag/keyboard reorder unaffected.