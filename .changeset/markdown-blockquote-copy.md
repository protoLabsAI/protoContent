---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Markdown: blockquotes in `<Markdown>` now get a hover/focus copy button (the same `CodeBlockCopyButton` and copied confirmation as code blocks) that copies the quote's plain text. It renders on the outermost quote only and is on by default; opt out with `controls={{ blockquote: false }}` (or `controls={{ blockquote: { copy: false } }}`).
