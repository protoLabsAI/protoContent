---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add `InlineFrameCard` (+ `InlineFrameCardState`) to `@protolabsai/ui/ai` — a live embedded frame hosted inline in a transcript, the shared surface behind protoAgent's ArtifactRefChip and FrameComponentHost (ADR 0118 D2/D5). It folds the former streaming/BuildingCard placeholder in as a `state` (#574) so the build hands over to the live frame in the same box.

Its central invariant is **no layout jump**: `live`, `loading`, `building` and `resume` share one root `<section>` and one body box held at the same height, so switching states never resizes the outer box. `loading` overlays the mounted frame with a Skeleton; `building` shows a Skeleton plus a status line in an `aria-live="polite"` region (and a determinate Progress when `progress` is set); `resume` makes the whole body one keyboard-reachable button. `superseded` and `unavailable` are compact inline chips instead of the card. It reuses the DS `Skeleton`, `Progress` and `Button` rather than inventing chrome, and is styled by new token-only `.pl-frame-card*` / `.pl-frame-chip*` rules in `@protolabsai/ui-css/styles/ai.css`.
