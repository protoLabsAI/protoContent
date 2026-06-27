---
"@protolabsai/ui": minor
---

AppShell + TabBar: expose context-menu hooks for rails and tabs (#340).

- **`TabBar`** gains **`onTabContextMenu(id, e)`** — right-click a tab to open a host `Menu` (rename / close / move…) instead of the native menu. And **`onClose` now passes the originating event** (`onClose(id, e)`) so a consumer can branch on modifiers — e.g. Shift+click to quick-delete without a confirm dialog. Backward-compatible: existing `onClose(id)` callers ignore the extra arg.
- **`AppShell` / `SurfaceRail`** `onRailContextMenu` (`onContextMenu`) now also fires on the **empty rail background** — `id` is `""` (guarded on `target === currentTarget` so a button's own handler isn't shadowed by the bubbling background handler). Lets a host offer rail-level actions (e.g. restoring a hidden surface) on a right-click of the rail itself.

These let consumers drive context menus through first-class props instead of DOM delegation (sibling-index lookups, capture-phase close interception, `getByRole` background hit-testing).
