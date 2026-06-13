---
"@protolabsai/ui": minor
---

Expand `@protolabsai/ui/ai` with composer, streaming, and message-action affordances:

- **PromptInput** — `attachments: PromptAttachment[]` renders removable chips above the field (file glyph / image thumbnail, name, size); `onRemoveAttachment` reveals the ✕; `onAttach` adds a built-in attach button (host owns the picker).
- **Conversation** now owns its scroll — with `autoScroll` (default) it sticks to the bottom as content streams in and surfaces a **jump-to-latest** button when the reader scrolls up. Give it a bounded height to scroll.
- **TypingIndicator** — pre-token "assistant is typing" dots (`role="status"`), distinct from `StreamingCursor`; honors `prefers-reduced-motion`.
- **MessageActions** / **MessageAction** — a hover toolbar (copy / regenerate / thumbs up / down). Plain actions vs toggles (`active` → `aria-pressed`); reveals on hover/focus, always-on for touch, `pinned` to keep it shown.

All presentation-only (host owns data), `--pl-*` token-driven, no new dependencies.
