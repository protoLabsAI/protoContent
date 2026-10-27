---
"@protolabsai/ui": patch
---

DropdownSelect and Menu: a single touch (or pen) tap on the trigger now opens the menu and keeps it open. Radix's trigger toggled open on `pointerdown` for every pointer type, so on touch the rest of that same tap (pointerup, the synthetic click, and the non-modal dismissable layer's outside-pointer handling) immediately closed it — you had to press, slide onto an option and release. A small internal helper defers the open to the trailing `click` for touch/pen and leaves mouse and keyboard behaviour unchanged. No public API, markup, class, token or CSS changes.
