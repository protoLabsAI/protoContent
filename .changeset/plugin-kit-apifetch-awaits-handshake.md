---
"@protolabsai/ui": patch
---

`plugin-kit.js`: `apiFetch` now awaits the console's bearer handshake (`protoagent:init`) before sending, bounded to 2 s, when the page is embedded in the console. A view's first request fired from module scope used to race the handshake (the console posts it after the page's scripts run) and go out unauthenticated — "401 Unauthorized" on every token-gated host until a manual refresh. Top-level pages don't wait; a null-token init (open-mode host) releases immediately; a console that never posts can't hang a view. New `whenReady(timeoutMs)` export; `apiFetch` also registers the listener + `ready` ping itself, so a page that skipped `initPluginView` still gets the bearer.
