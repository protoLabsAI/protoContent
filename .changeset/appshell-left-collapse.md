---
"@protolabsai/ui": minor
---

AppShell: left-column collapse + symmetric overdrag-to-close resize. New left-column API mirroring the right (`leftCollapsed`, `onLeftCollapse`, `minLeftWidth`) drives the left-panel close button. The divider is now one zero-sum handle — dragging grows one column as it shrinks the other, and overdragging 64px past a column's min toward its rail snaps that side closed (width preserved for restore). The surviving column fills the stage when its sibling is collapsed.
