---
"@protolabsai/ui": patch
---

CommandPalette: Escape now reliably pops back from inline plugin (iframe) views and when focus has fallen to the body after a morph. The host listens for Escape at the window level (not only the panel's `onKeyDown`), and `pluginView` wires Escape inside the same-origin iframe straight to `back()` and focuses the frame on open. Cross-origin frames degrade gracefully (the window-level Escape still covers panel focus).
