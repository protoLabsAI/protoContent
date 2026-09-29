---
"@protolabsai/ui": patch
---

ui/Button: document the raw-`<button>` rule as Storybook docs on the Button story meta (`parameters.docs.description.component`). Per [protoContent#551](https://github.com/protoLabsAI/protoContent/issues/551): action buttons — a label or icon that does one thing — use the DS `Button`; a raw `<button>` is sanctioned only for composite row/trigger elements (a whole-row drawer item with icon + label + trailing meta, an agent-switcher trigger, a history-row toggle), which must carry `type="button"`, use the DS focus-visible ring and the DS color/spacing/type tokens with no literals, and have multi-element children. Docs-only: Button's API, styles and existing stories are unchanged.
