---
"@protolabsai/ui": minor
---

Add the **AppShell** convergence — the operator-console shell, lifted from protoAgent's production ADR 0035 dual-rail layout (#142, #143, #144):

- **`SurfaceRail`** — vertical icon rail both the left and right rails render through. Props-driven `RailItem[]` with `badge` (count, caps at "9+") or `dot` (pulsing). `onContextMenu` is the integration point for the DS `Menu` (right-click → host opens `menuRef.open({x,y})`). Closes #142.
- **`MobileNav`** — `<768px` shell: bottom quick-bar (first 5 pinned surfaces) + a "More" button that opens the full surface list in the DS `Drawer`. (Dropped the original `lucide-react` icons — the package stays icon-agnostic; the hamburger is an inline SVG.) Closes #143.
- **`AppShell`** — the composite: `[left rail][left column][resize handle][right column][right rail]`, collapsing to `MobileNav` below `mobileBreakpoint`. **Controlled** — the host owns the surface registry and persists rail order / widths / active state; AppShell owns layout + the resize/mobile mechanics. Resize handle is plain pointer math (clamped `minRightWidth`–`maxRightWidth`, default 280–720) with keyboard `←/→` nudge and full a11y (`role="separator"`, `aria-valuenow/min/max`, `aria-orientation`); `rightCollapsed` hides the right column. Move/reorder stay app-side, driven from the rail context menu (`onRailContextMenu`). Closes #144.
