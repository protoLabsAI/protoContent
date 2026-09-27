---
"@protolabsai/ui": patch
"@protolabsai/ui-css": patch
---

Menu: add long-menu + `className` Storybook stories and CSS/class regression tests.

Adds a "Long menu" story (42 items in a constrained frame) that demonstrates the `.pl-menu` height cap scrolling with arrow-key focus still reaching every item, and a `className` story showing the per-instance merge hook. Locks the behavior with tests: `ui-css/styles/menu.test.mjs` asserts the base `.pl-menu` keeps `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)`, `overflow-y: auto` and `overscroll-behavior: contain` in both `menu.css` and the generated `plugin-kit.css`, and `ui/src/__tests__/menu-class.test.mjs` locks the top-level content class list to `cx("pl-menu", className)` so `pl-menu` is never dropped. Tests-only; no runtime or CSS behavior change.
