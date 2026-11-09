---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add an opt-in `size` prop to `Dialog` (`"default"` | `"wide"`, default `"default"`). `"wide"` adds the `pl-dialog--wide` class, a near-full-screen width — `calc(100dvw - 2 * var(--pl-space-4))` (with a `100vw` fallback) mirroring `.pl-dialog--fill` on the inline axis, so `size="wide" height="fill"` leaves an even `--pl-space-4` margin on all four sides. `"default"`/omitted adds no class, so existing markup is byte-for-byte unchanged, and an explicit `width` prop still wins as the inline width. No new tokens; `a11y` unchanged.
