---
"@protolabsai/ui": patch
---

Docs + types: clarify that `TabItem.badge`, `SideNavItem.badge`, and `TabBarItem.badge` take a RAW value (a number or short string, e.g. `3` or `"New"`), never a `<Count>` element. `Tabs`/`SideNav`/`TabBar` wrap the value in `Count` themselves in the expanded strip/rail, and the collapsed responsive switcher menu renders the same raw value in its aria-hidden `.pl-menu__badge` slot — so passing a `<Count>` nested a pill inside a pill. Adds an exported `NavBadgeValue = string | number` documentation alias referenced by the JSDoc, and a note on `Count`. No runtime or CSS change; `badge` stays typed `ReactNode`, so this is non-breaking.
