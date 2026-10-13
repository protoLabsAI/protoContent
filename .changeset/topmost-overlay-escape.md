---
"@protolabsai/ui": patch
---

Dismiss only the top-most modal overlay on Escape, leaving dialogs open when an interactive popover or menu consumes the key. Preserve body scroll lock until the last overlay closes, including out-of-order removal.

Honor child Escape handlers that prevent default or stop propagation. An open tooltip now takes one Escape before its dialog, preserving tooltip dismissal without moving focus.
