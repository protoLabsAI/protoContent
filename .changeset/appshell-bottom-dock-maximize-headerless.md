---
"@protolabsai/ui": patch
---

AppShell bottom dock: fix maximize in hosts that render their header outside the shell. The maximize gesture only fired on an overshoot *past* the content-collapse point, and that overshoot has room to happen only when the shell renders a `header` (slack above the content row). A host whose topbar lives outside the AppShell (no `header` prop) had no slack, so the panel capped at "content collapsed, util bar still showing" and never went full-screen. Maximize now triggers on **either** signal — the overshoot **or** the handle dragged to the top edge of the frame — so it works regardless of where the host puts its chrome. Adds a `WithBottomDockNoHeader` story reproducing the header-less layout.
