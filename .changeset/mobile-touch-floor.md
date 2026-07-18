---
"@protolabsai/ui": minor
---

Touch-input floor for every `.pl-*` control (`styles/touch.css`).

The system was built hover-first. On a phone it shipped no form control at >=16px (so iOS
Safari zoomed the viewport on every focus), no tap-highlight suppression, no `touch-action`
outside dnd-kit's `none`, no `:active` states anywhere — the only press feedback in the
system was `:hover`, which touch never delivers — and composer send/attach/stop at 30x30,
attachment chip-remove at 18x18, dialog close at 24x24, all under the 44px HIG minimum.

Gated on `@media (hover: none)`, the idiom already used by `ai.css` and `markdown.css`, so
this keys off input capability rather than viewport width and hover-capable narrow windows
keep the compact look. Hit targets grow via an `::after` overlay rather than by resizing the
boxes, so dense toolbars don't reflow for existing consumers.

Also in this release:

- `env(safe-area-inset-*)` on `.pl-mobilenav` and `.pl-drawer` (ungated — the insets resolve
  to `0px` off-device). Consumers were patching the nav inset downstream; it belongs here.
- `.pl-dialog` and `.pl-cmdk__panel` gain `dvh` max-heights with `vh` fallbacks. With `vh`
  alone they overshoot the visible viewport on mobile and their footers — the confirm/cancel
  row — sit under the URL bar.
- `overscroll-behavior: contain` on `.pl-dialog__body`, `.pl-drawer__body` and
  `.pl-appshell__mobile-stage`. The `body { overflow: hidden }` lock in `overlays.tsx` does
  not stop iOS touch-scroll chaining; this does.
- The markdown TABLE toolbar gains the `(hover: none)` fallback its image-toolbar sibling
  already had — it was unreachable on touch.
