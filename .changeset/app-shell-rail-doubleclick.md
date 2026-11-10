---
"@protolabsai/ui": minor
---

AppShell: add an additive `onRailDoubleClick(side, e, id)` hook that fires once per native double-click on a rail icon (left/right/bottom, active or not), mirroring `onRailContextMenu`. A single click still runs `onSelect`; keyboard selection and drag are unaffected. The underlying `SurfaceRail` gains a matching `onDoubleClick(e, id)` prop, wired on both the plain and drag-to-reorder rail paths. Omit the prop for no double-click behaviour.
