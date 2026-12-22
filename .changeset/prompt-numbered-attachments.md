---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

PromptInput: numbered, toned, openable attachments. `PromptAttachment` gains optional `number` (a leading `.pl-prompt__chip-num` badge), `meta` (trailing mono detail), `tone: "info" | "warning"` with a required visible `status`, `label` (accessible name) and `inert`. A new `onOpenAttachment(id)` prop turns each non-inert chip body into a `button.pl-prompt__chip-open`. With `onRemoveAttachment`, Delete/Backspace on a focused chip control removes the chip (`aria-keyshortcuts`), and focus moves to the next chip's ✕, else the previous chip's ✕, else the field. Plain attachments render as before (the ✕ now also carries `aria-keyshortcuts`). New CSS: `.pl-prompt__chip-num`, `-meta`, `-dot`, `-open`, `--info`, `--warning`.
