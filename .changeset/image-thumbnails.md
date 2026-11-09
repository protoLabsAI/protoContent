---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add `ImageThumb` and `ThumbnailStrip` to `@protolabsai/ui/data`. `ImageThumb` is a square image tile — standalone it renders as a `<button aria-pressed>`, inside a `ThumbnailStrip` it renders as a `role="option"` with `aria-selected` and roving tabindex. It supports `loading` (DS `Spinner` + `aria-busy`), `pruned` (image-less placeholder), `badge`, `starred`, `onSelect`, and `size` (`"sm"` | `"md"`); state conveyed by visual markers is folded into the accessible name (base name is `alt`). `ThumbnailStrip` is a `role="listbox"` with `aria-label`/`aria-orientation` and roving tabindex (exactly one item tabbable): ArrowLeft/Right (and Up/Down) + Home/End move focus, Enter/Space select and call `onValueChange`; `connectors` draws a decorative `→` between items and `branches` renders a count chip. Overflow scrolls horizontally, reusing the DS `ScrollArea` (`.pl-scroll`). Styled with `.pl-thumb*` / `.pl-thumbstrip*` over `--pl-*` tokens (accent selected ring, focus-token focus-visible ring, sizes off the space scale).
