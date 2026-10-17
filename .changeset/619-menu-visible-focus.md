---
"@protolabsai/ui": patch
"@protolabsai/ui-css": patch
---

Menu (#619): keyboard focus on menu rows is now visible. The shared `.pl-menu__item` (ordinary `MenuItem`, `menuitemradio` rows, and `MenuSub` triggers) cleared the UA outline and only swapped the background on `[data-highlighted]`, so arrow/typeahead focus read as ~1.1:1 against the row — effectively invisible and short of WCAG 1.4.11. A keyboard-only `:focus-visible` ring in the DS `--pl-color-focus` token now paints on keyboard traversal; it is inset (negative `outline-offset`) so it follows the row's radius and survives the menu's overflow clip at the scrolled top/bottom edge. Pointer hover is unchanged (fill-only `[data-highlighted]`, no always-on ring); disabled/destructive behavior, Radix keyboard ownership, all public props/exports and emitted HTML are unchanged. The generated `plugin-kit.css` is regenerated to match.
