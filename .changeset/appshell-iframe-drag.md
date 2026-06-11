---
"@protolabsai/ui": patch
---

AppShell: fix the janky divider drag and lost collapse when a panel hosts an iframe.

The divider/reopen gesture tracks the pointer on **window** listeners, so an iframe in
a panel (a plugin view, an embedded doc) captured `pointermove`/`pointerup` the instant
the pointer crossed it — the column stopped following the pointer (stuttery drag) and the
pointer-up that **commits a collapse** was swallowed, so the panel "didn't close right."
It felt smooth in Storybook only because the stories used plain `<div>`s.

While a gesture is live we now lay a transparent fixed **drag overlay** over the shell:
it keeps the pointer on the window and carries the `col-resize` cursor over iframes (which
the frame's `cursor` alone can't reach). Iframes are also made `pointer-events: none` for
the duration as a belt-and-suspenders guard. Added a `WithIframePanels` story so the iframe
case is exercised in Storybook going forward.
