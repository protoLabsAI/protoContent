---
"@protolabsai/payload": patch
---

Lab board: add Vitest unit tests for the pure gate helpers (`getVerdict`, `formatValue`, `formatDelta`, `getBaselineValue`, `isHigherBetter`, `getGateThreshold`, `statusForVerdict`) in `lab-gates.ts`. Covers all verdict branches, float-noise trimming, baseline fallback chain, and higher/lower-is-better dispatch.
