---
"@protolabsai/ui": patch
---

Stats derives its desktop column count from the number of Stat children, so a 3-stat row renders a clean 3-up instead of leaving a trailing gap in the fixed 4-column grid. Falls back to 4 columns when the count is unavailable. No call-site changes needed.
