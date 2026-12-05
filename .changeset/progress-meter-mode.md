---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Progress gains a meter mode: `role="meter"` labels the track by its visible caption (`aria-labelledby`), clamps `aria-valuenow` to `[0, max]` and carries the real value in `aria-valuetext` (`valueText`, defaulting to "{value} of {max}" plus each mark). New `marks` draw aria-hidden `.pl-progress__mark` threshold ticks (token-coloured, 2px). Default Progress markup is unchanged.
