---
"@protolabsai/design": minor
"@protolabsai/ui": patch
---

Add the video-bookend motion-token foundation (protoLabs bookends v1, #606 slice 1). Three additive canonical tokens ship: `--pl-motion-duration-shot` (600ms), `--pl-motion-duration-bumper-fade` (300ms), and `--pl-motion-ease-video` — a CSS `linear()` easing serialized from 65 uniform samples of the exact easeInOutCubic. A new pure, acyclic `src/video-motion.js` is the single source for the easing: `videoEase(u)` is the exact finite-clamped runtime curve, and the emitted `linear()` is a faithful approximation of it (≥ 8-dp stops, exact 0/1 endpoints, ≤ 4e-4 error), never a cubic-bezier lookalike. Existing UI motion and all other tokens are unchanged; the new durations/easing are theme-invariant and have no renderer consumer yet (that lands in a later slice). The published `@protolabsai/ui` plugin-kit.css (the no-build DS bundle, which inlines the design tokens) is regenerated so its `--pl-*` set stays in sync — a patch-level additive change, no component behavior touched.
