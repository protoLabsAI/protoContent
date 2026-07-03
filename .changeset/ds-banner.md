---
"@protolabsai/ui": minor
---

Add `Banner` — a prominent, app-level status strip. A louder cousin of `Callout`:
full-width, tinted to the `Status` tone, with an optional `action` slot (a call-to-action
button) and an optional `onDismiss` (renders a ✕). Built for transient app state at the
top of a surface — e.g. "agent stopped — [Start]" — where `Callout` is for inline notes.
Exported from `@protolabsai/ui/primitives`; styled via `.pl-banner` in the primitives CSS.
