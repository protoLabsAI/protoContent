---
"@protolabsai/ui": minor
---

AppShell: the divider and reopen handles are now grab-and-drag only for pointer interactions — click/tap open/close toggling lives on the rail icons (the host's `onSelect`). Keyboard reopen (Enter/Space on a collapsed edge) is unchanged.

- Removed the divider's double-click-to-collapse.
- Removed the reopen handle's tap-to-open shortcut (a click that doesn't drag the side past its collapse threshold no longer pops the panel open).

Dragging the divider fully toward one side collapses that side (and grows the other to fill); dragging a collapsed edge sizes it back open. This drops the overlapping click affordances that made the handle feel ambiguous next to the icon toggles.
