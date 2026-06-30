---
"@protolabsai/ui": minor
---

`SecretInput`: a password field with a reveal toggle — a trailing eye button swaps the value between masked and plain text. Same props as `Input` (`type` is managed internally; the toggle is `tabIndex={-1}` so tab order skips it). For API keys, tokens, and secrets where an operator needs to verify what they typed or pasted.
