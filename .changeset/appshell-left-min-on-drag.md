---
"@protolabsai/ui": minor
---

AppShell: a divider drag can now shrink the LEFT column all the way to
`minLeftWidth`, regardless of `maxRightWidth`. The single zero-sum divider made
`maxRightWidth` double as a floor on the left (on a wide span the left couldn't
go below `spanW − maxRightWidth` ≈ 50%, springing back when dragged smaller). A
user drag (and keyboard resize) now respects only the two column mins via a new
`clampDrag`; `maxRightWidth` still caps default/reopen widths via `clampOpen`.
