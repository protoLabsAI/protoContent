---
"@protolabsai/ui": patch
---

TabBar `responsive`: double-clicking a tab in the expanded strip edits its name in place
inside the tab again, as the non-responsive TabBar does. Since the collapsed switcher landed
(#609) that double-click opened the shared full-width `.pl-tabbar__editor` row under the whole
strip. The TabBar now tracks where a rename started: a double-click mounts the inline
`EditableText` inside that tab (Enter/Escape return focus to the tab; if a resize collapses
the strip mid-rename the edit ends without committing and focus moves to the visible
switcher), while the "Rename…" item in the collapsed switcher's Manage submenu still uses the
single shared editor. At most one rename input is mounted at a time. No CSS change.
