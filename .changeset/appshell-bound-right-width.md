---
"@protolabsai/ui": patch
---

AppShell: bound the right column's rendered width to the space actually available (protoAgent#4686). A ResizeObserver measures the span the two columns share and the right column renders at `min(rightWidth, span − minLeftWidth)`, so a stored width wider than the window no longer pushes the panel and right rail off-screen or drops the main column to 0px. The left column keeps its `minLeftWidth`, and the handle's aria + the panel's own width (so plugin container queries see the real size) report the effective width.

The stored `rightWidth` is never rewritten by a resize, so widening the window restores the user's size verbatim. When the bounded width would fall below `minRightWidth` the panel hides for that frame without mutating the store; because the store stays open (this is a width-forced hide, not a user collapse) no reopen strip is shown — one there could not reopen into the missing room and its gesture would corrupt the stored width — and the panel returns at the stored width once the window is wide enough. A live divider drag is exempt from the bound, so drag-to-collapse (and left overdrag-collapse) keep working, and a bare press on a bounded handle never commits the bounded width over the stored one.

Also give `bottomItems` a stable default: a fresh `[]` per render changed `propOrder` every render, which looped the rail-order re-sync effect forever in hosts that omit the prop.
