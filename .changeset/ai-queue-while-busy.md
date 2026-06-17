---
"@protolabsai/ui": minor
---

AI kit: queue-while-working (mid-turn steering) support. `PromptInput` gains a `busy` mode that keeps the field live while a turn streams — Enter/Send routes to a new `onQueue` (instead of `onSubmit`), the send button stays "Send", and a self-contained Stop control renders beside it when `onStop` is given. This replaces the awkward `loading` toggle (which swapped Send→Stop and disabled the field) for chat surfaces that let a user steer a running turn. `Message` gains a `queued` state (`queued`, `queuedLabel`, `onCancel`) — a dimmed pending bubble with a spinner and an optional ✕ to cancel before the steer is consumed. Together they let a consumer drop hand-rolled steering UX. The simple `loading` mode is unchanged and still available for one-shot composers.
