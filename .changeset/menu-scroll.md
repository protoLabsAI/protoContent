---
"@protolabsai/ui": patch
"@protolabsai/ui-css": patch
---

Menu: cap the base `.pl-menu` height and accept a `className`.

`.pl-menu` now sets `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)` with `overflow-y: auto` and `overscroll-behavior: contain`, so a long menu scrolls inside the collision-aware space Radix measures instead of running off the viewport. DropSelect's existing `.pl-menu.pl-dropselect__menu` rule still wins on width. `<Menu>` gains an optional `className` that merges onto the top-level content alongside `pl-menu` (submenus are unchanged); omitting it leaves the class list and all Radix keyboard/focus/collision behavior exactly as before.
