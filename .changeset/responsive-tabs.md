---
"@protolabsai/ui": minor
---

feat(ui): Tabs — opt-in `responsive` (collapse to a dropdown on narrow containers)

`<Tabs responsive>` collapses the horizontal strip to a `<select>` dropdown when its
**container** is narrow (a CSS container query — responds to the Tabs' own width, not
the viewport, so it works inside a narrow panel/split). Adds optional `responsive` +
`ariaLabel` props; the non-responsive output is unchanged (no breaking change).
