---
"@protolabsai/ui-css": patch
---

Fix stale `var()` fallbacks in `@protolabsai/ui-css/styles/embed.css` (ds_drift / ADR 0118). These fallbacks only apply to a sandboxed frame with no host `--pl-*` snapshot, and were off the DS: the `border-radius` fallback on the input and button rules was `6px` (that's `--pl-radius-md`) where the DS base `--pl-radius` is `4px`, so both now fall back to `4px`.

The `background` fallbacks on those same two rules keep `transparent` deliberately — a hardcoded colour would be wrong in one of the two themes, so a no-snapshot frame inherits the page ground instead — and carry a `ds-audit-ignore stale-fallback` comment to mark the keep. No selector or specificity change: every rule stays inside `:where()` at (0,0,0).
