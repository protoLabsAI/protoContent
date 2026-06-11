---
"@protolabsai/ui": patch
---

AppShell: drop the drag overlay added in 0.26.1 — it covered the divider handle and
swallowed the second click of a double-click, breaking double-click-to-collapse. The
iframe-drag fix stays via `.pl-appshell-frame--dragging iframe { pointer-events: none }`:
the window keeps the gesture when the pointer crosses a plugin iframe, and the `col-resize`
cursor still shows over the iframe (inherited by the column behind it). Resizing over
plugin iframes stays smooth; double-click-to-collapse works again.
