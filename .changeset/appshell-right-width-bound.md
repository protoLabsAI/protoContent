---
"@protolabsai/ui": patch
---

AppShell's right column stays inside the window. A saved `rightWidth` wider than the available span now renders at what fits, leaving the left column its `minLeftWidth`, and comes back when the window widens. The stored width isn't rewritten by a resize, so nothing changes for hosts that persist it. Below `minRightWidth` the panel keeps narrowing instead of collapsing, and it stays mounted.

Also fixes an endless re-render in AppShell when a host omits `bottomItems`: the `[]` default was a new array on every render.
