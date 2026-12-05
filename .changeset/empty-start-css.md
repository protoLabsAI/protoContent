---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add the `.pl-empty--start` modifier: a start-aligned, in-list empty-state layout (`align-items: flex-start`, `text-align: start`, `padding-block: var(--pl-space-4)`) that overrides the centred `.pl-empty--slotted` scaffold when both classes are present. The `.pl-empty`, `.pl-empty__title` and `.pl-empty__desc` font sizes and the `.pl-empty` padding now use type-scale and spacing tokens (`--pl-font-size-sm`, `--pl-font-size-base`, `--pl-space-4`) instead of px/rem literals. Computed values are unchanged. Ships in the ui-css primitives partial and the no-build plugin kit.
