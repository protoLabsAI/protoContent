---
"@protolabsai/ui": minor
---

ui: AppShell/MobileNav — add an optional `moreTab?: boolean` prop (default `true`) that controls the built-in "All surfaces" (More) tab and its overflow `Drawer`. Passing `moreTab={false}` skips rendering both, for hosts that fold "more" into their own chrome (e.g. protoAgent's header drawer, which otherwise hides the DS tab with a CSS override). `AppShell` forwards the prop to its `MobileNav`. Default behaviour is unchanged — omitting the prop renders exactly as before.
