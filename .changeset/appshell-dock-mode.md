---
"@protolabsai/ui": minor
---

AppShell dock mode — opt-in `dockTabs`: a sortable tab strip atop the left panel that shares the rails' **single** DndContext. A tab can be dragged onto a rail (**tear-out** → it becomes a top-level panel) and a rail item dragged into the strip (**re-dock** → a tab); both also reorder. Tabs are controlled via `dockActiveTab` / `onDockSelect`, closable via `onDockClose`, carry an optional `icon`, and `onDockMove` reports the new rail + tab order after a drag (moves commit on drop). Requires `onRailReorder` (the shared context). The host owns tab content — render it in `leftContent` keyed on the active tab. A torn-out tab renders in the rail only if its id also resolves to a rail item, so views should share one id-space across `dockTabs` and the rail items. The rail-only path is byte-for-byte unchanged when `dockTabs` is absent.
