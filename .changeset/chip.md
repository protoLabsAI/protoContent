---
"@protolabsai/ui": minor
"@protolabsai/ui-css": patch
---

ui: add `Chip` — an inline reference chip (icon · label · meta, plus an optional note in `block` mode). A Chip points at an object; activating it opens or navigates that object. The rendered element follows behaviour: `onClick` → `<button type="button">`, `href` → `<a>`, neither → an inert `<span>`. Discriminated-union props reject illegal combinations (`onClick`+`href`, `note` without `block`, `tone` without `status`). Interactive chips read as clickable at rest and take Button's focus ring; toned chips keep their border through hover and carry a visible status word. Replaces the hand-rolled `ArtifactRefChip` / `CodeRefChip` / `ScheduledChip` copies in protoAgent. Tokens only; `.pl-chip` ships in `plugin-kit.css`.
