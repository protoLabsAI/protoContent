---
"@protolabsai/ui": minor
---

Add **EditableText** — the canonical inline-rename control (label flips to an input in place; Enter commits, Esc cancels, blur commits or cancels by prop; optional `validate`; uncontrolled double-click or controlled via `editing`/`onEditingChange`). Extracted from TabBar's private rename rather than added alongside it: **TabBar now renders `EditableText`** and its bespoke `.pl-tabbar__edit` is deleted — one inline-editor in the DS instead of two. The fleet/session rename surfaces (protoContent #195) can drop their bespoke copies onto this.
