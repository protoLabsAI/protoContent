---
"@protolabsai/ui": minor
"@protolabsai/ui-css": patch
---

ui: add a `height` prop to `Dialog` — `"content"` (default, unchanged: sized to its content, capped by the shared max-height), `"tall"` (a fixed tall dialog, `min(90dvh, 1000px)`), and `"fill"` (grows the dialog to the viewport cap). For `"tall"`/`"fill"` the body becomes a flex column with `min-height: 0` that fills the leftover space and scrolls internally, so the head and footer stay pinned. Uses `dvh` with a `vh` fallback. Retires the `.pl-dialog` / `.pl-dialog__body` height + flex-body override hotspot in protoAgent (docviewer, MCP catalog browse, settings). The Dialog DOM is otherwise unchanged and the default is byte-for-byte identical to today. Tokens only; the new `.pl-dialog--tall` / `.pl-dialog--fill` / `.pl-dialog__body--fill` rules ship in `plugin-kit.css`.
