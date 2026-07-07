---
"@protolabsai/payload": patch
---

Lab board: consolidate the duplicated gate-fetch effect into a shared `useGateThresholds()` hook. LabBoard and CompareModal previously each carried a byte-identical `useEffect` fetching gate thresholds from the HF dataset; both now call the hook, which also aborts the in-flight request on unmount so a late resolve never calls setState on an unmounted component.
