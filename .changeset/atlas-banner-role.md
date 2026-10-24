---
"@protolabsai/ui": patch
---

Banner: add a `role?: "status" | "alert"` prop (default `"status"`) applied on the root independently of `tone`. This preserves the polite live-region default for every banner — including a red `tone="error"` one — and exposes a deliberate assertive opt-in, so visual tone no longer implicitly chooses live-region urgency (WCAG 4.1.3). Classes, styles, DOM structure, and all existing defaults are unchanged; the prop is purely additive.
