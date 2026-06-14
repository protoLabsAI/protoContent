---
"@protolabsai/ui": minor
---

**PromptInput** — host-extension seams for command palettes and paste-to-attach (all additive, opt-in):

- `inputRef` — forwarded ref to the underlying textarea (focus it, read the caret for an @-mention / slash menu); merged with the internal auto-grow ref.
- `onKeyDown` — runs **before** the built-in Enter-to-submit; call `e.preventDefault()` to take over the key, so a host can drive a command-menu / autocomplete from the field (↑/↓/Enter/Esc).
- `onPaste` — paste handler on the field, for paste-to-attach (the host reads the clipboard).
- `overlay` — element rendered inside the now-`position: relative` prompt container, to anchor a popover (e.g. a slash-command dropdown above the field).

No behavior change when the new props are omitted.
