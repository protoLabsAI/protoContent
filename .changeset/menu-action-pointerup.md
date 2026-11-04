---
"@protolabsai/ui": patch
---

menu: a `MenuItem` trailing `action` no longer also selects its row. Its click stopped `pointerdown` from reaching the item but not `pointerup`, which Radix answered with a synthetic click on the item; in the protoAgent fleet switcher, starring an agent navigated to it.
