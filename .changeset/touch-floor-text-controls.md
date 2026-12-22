---
"@protolabsai/ui-css": minor
"@protolabsai/ui": minor
---

Touch floor for text controls: under `@media (hover: none)`, text buttons (`.pl-btn`, every size), segmented tab pills (`.pl-seg`) and interactive chips (`button.pl-chip`, `a.pl-chip`) get a centred 44×44px `::after` hit area without changing their rendered size, plus transparent tap highlight, `touch-action: manipulation` and an `:active` press state. `.pl-select` (native Select and the DropdownSelect trigger) gets `min-height: 44px`. Hover-capable devices render exactly as before. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new rules.
