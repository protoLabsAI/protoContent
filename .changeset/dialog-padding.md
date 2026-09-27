---
"@protolabsai/ui": minor
"@protolabsai/ui-css": patch
---

Dialog: add an opt-in `padding` prop (`"default" | "roomy" | "none"`).

`<Dialog>` gains a `padding` prop controlling the body padding without shifting the app-wide default. `"roomy"` adds `.pl-dialog__body--roomy` (24px / `--pl-space-6`) for airier content dialogs; `"none"` adds `.pl-dialog__body--flush` (0) for edge-to-edge bodies; `"default"` (or omitting the prop) leaves the markup and CSS exactly as before (`--pl-space-4`). New token-only `.pl-dialog__body--roomy` / `.pl-dialog__body--flush` rules land in `overlays.css` and the regenerated `plugin-kit.css`.
