---
"@protolabsai/ui": patch
---

`EditableText` is now IME- (composition-) safe and finalizes exactly once. Enter and Escape are ignored while an IME composition is open — honoring both the tracked compositionstart/compositionend lifecycle and `nativeEvent.isComposing` — so confirming/cancelling a candidate no longer commits or cancels the edit. A session now finalizes once: the keyboard path followed by a trailing blur no longer double-fires `onCommit`/`onEditingChange`, and a blur that lands mid-composition is deferred to compositionend rather than committing a half-formed draft. All existing public props and behavior are unchanged — trimmed empty/unchanged values still skip `onCommit` while ending the session, `validate` refusal keeps the session live, and `commitOnBlur`, `onCancel`, and `onEditingChange` contracts hold. Prerequisite for protoContent#609 responsive navigation switchers (collapsed TabBar rename); no public API changes.
