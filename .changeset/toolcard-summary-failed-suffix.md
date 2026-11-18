---
"@protolabsai/ui-css": patch
"@protolabsai/ui": patch
---

ToolCardSummary: only the "· N failed" suffix is coloured red, not the whole label.
A folded chip with one failure among many successes ("17 tools · 1 failed") used to
render the entire text in `--pl-color-status-error`, which read as if the whole block
had failed. The count now stays in the head's `--pl-color-fg-muted` (`--pl-color-fg`
on hover), same as a successful chip, and the suffix is wrapped in a new
`.pl-toolcard-summary__failed` span that carries `--pl-color-status-error`. The
`.pl-toolcard-summary--error .pl-toolcard-summary__text` rule is removed. The span
sits inside `.pl-toolcard-summary__text`, so ellipsis truncation still applies and the
element's textContent — and the button's accessible name — is unchanged
("17 tools · 1 failed"). The aggregate ✕ status glyph is unchanged. Tokens only; the
regenerated plugin-kit.css bundle carries the new rule.
