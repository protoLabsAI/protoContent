---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Message: add an `origin` slot — a "from ‹source›" provenance line for a message sent on the user's behalf (ADR 0118 D4, #575). It renders as its own block line above the message content (never inline, so the label can't run into the text). Pass `origin={{ label, icon?, onClick? }}`: with `onClick` it renders a `<button>` (e.g. jump to the frame that proposed the message), otherwise a non-interactive `<div>`; the icon is decorative. Works for every role; the user role is the main use.
