---
"@protolabsai/ui": patch
---

Migrate the nav/app-shell count badges to the typed `Count` primitive. Tabs, SideNav, TabBar, and AppShell's rail now render their count pill via `<Count>` (AppShell keeps the "9+" cap through `variant="rail"`) instead of hand-written `.pl-count` spans. Rendered markup is unchanged.
