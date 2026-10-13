---
"@protolabsai/ui": patch
---

Dismiss only the top-most modal overlay on Escape, leaving dialogs open when an interactive popover or menu consumes the key. Preserve body scroll lock until the last overlay closes, including out-of-order removal.

Honor child Escape handlers that prevent default or stop propagation. An open tooltip now takes one Escape before its dialog, preserving tooltip dismissal without moving focus.

Escape inside a modal palette nested in a Dialog or Drawer now pops only its top view or closes only the palette. Modal palettes share the overlay scroll lock; inline palettes claim focused Escape without locking the page.
