---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add `ConfirmChip` and `ConfirmChipRejected` to `@protolabsai/ui/ai` — an inline, non-modal confirm (Send / Dismiss / optional "Always allow") that attaches to proposed content (ADR 0118 S19: "the frame proposes; the user decides").

The component owns the security invariants so no consumer can get them wrong: `role="alertdialog"` + `aria-modal="false"` with no portal, no focus trap, no autoFocus and no `.focus()` call (it never steals focus from a composer); a per-proposal trust reset keyed on `proposalKey`; and a one-shot latch that drops every confirm/dismiss/Escape after the first until `proposalKey` changes. Styled by new token-only `.pl-confirm-chip*` rules in `@protolabsai/ui-css/styles/ai.css`, with a `warning` tone.
