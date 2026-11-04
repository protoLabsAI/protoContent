---
"@protolabsai/ui": minor
---

menu: add `MenuGroup` and `MenuFilter` to `@protolabsai/ui/menu`

Two new pieces for building a filterable, sectioned `Menu` (the fleet switcher's design-system gaps):

- **`MenuGroup`** — a collapsible section header. A focusable row (`role="menuitem"`, `aria-expanded`) with a rotating chevron, an optional `count` Badge, and the section's rows as children. Toggling it never closes the menu; Enter/Space/click toggle, Left Arrow collapses and Right Arrow expands. Collapsed children are not rendered, so Radix's arrow-key roving focus skips over them. Controlled via `collapsed`/`onCollapsedChange`, or uncontrolled from `defaultCollapsed`.
- **`MenuFilter`** — a text box pinned at the top of a `Menu`. While it has focus, typed characters stay in the box instead of triggering the menu's typeahead; Down Arrow moves focus into the first row and Up Arrow from that row returns to the box; Enter calls `onSubmit`; Escape clears the text first and closes the menu only once the box is already empty. Controlled via `value`/`onValueChange`, with a clear button (the DS `Input`).

Additive: the existing `Menu` API, markup and keyboard contract are unchanged (with no `MenuFilter` present, Escape dismisses as before).
