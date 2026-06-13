---
"@protolabsai/ui": minor
---

Add `SideNav` to `@protolabsai/ui/navigation` — vertical section navigation (the settings-IA rail; closes #225).

The vertical sibling of `Tabs`: same controlled API (`active` + `onSelect`) and same `TabItem` slots (`icon`/`badge`/`disabled`/`locked`). Pass flat `items` or `groups` for labeled clusters; `header` pins content above the rail (e.g. a segmented scope toggle); `responsive` collapses the rail to a `<select>` when its container is narrow (container query, mirroring responsive `Tabs`). All `--pl-*` token-driven, no new dependencies.
