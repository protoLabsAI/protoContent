---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add `ImageDropzone` to `@protolabsai/ui/forms` — an image/file picker with three equivalent input paths: click / Enter / Space open a hidden file browser (the always-available non-drag path, WCAG 2.5.7), drag-and-drop, and paste (while focused, via the clipboard files). The chosen file is read to a data URL and handed to `onFile(file, dataUrl)`; a file whose type doesn't match `accept` (default `image/*`) is rejected inline — a DS `Callout` error tone inside a `role="alert"` region — and never reaches `onFile`. The drop target is a focusable `role="button"` named from `label`, with a visible focus ring and an optional `hint`. Passing `value` (a data URL or `src`) switches to a filled preview plus a labelled Clear button (`onClear`); `compact` renders a square thumb-sized slot and reuses `ImageThumb` md for the filled preview. It never renders a free-text media-reference field — picking from history is the consumer's job. Styled with `.pl-dropzone*` over `--pl-*` tokens (inset surface, dashed `border-strong`, accent drag-over border, focus-token ring).
