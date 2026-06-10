---
"@protolabsai/ui": minor
---

**BootGate**: failed state + own live-region (#203).

- `state?: "loading" | "failed"` (default `"loading"`) — `failed` hides the spinner (a spinner beside error copy + Retry reads as still-trying) and adds `.pl-bootgate--failed` as a styling hook.
- The root now carries `role="status" aria-live="polite"`, so screen readers announce `title`/`detail` swaps ("Starting…" → "isn't responding") without a host wrapper.

Lets protoAgent drop its live-region wrapper and the known failed-state spinner delta.
