---
"@protolabsai/ui": minor
---

`Dialog` and `Drawer` now portal to `<body>`, matching `Lightbox`.

Previously they rendered in place, so an overlay opened from inside a scoped surface
became a DOM descendant of it — and that surface's scope-local `.pl-dialog__*` /
`.pl-drawer__*` rules silently applied to every overlay opened from within it, not
just its own. In protoAgent, a Settings surface styling `.pl-dialog__body` reached
four unrelated nested dialogs, rendering them at zero padding with no scroll and a
forced height. Portalling also keeps a `position: fixed` overlay from landing under a
transformed ancestor.

**Heads up — this relocates every dialog and drawer in the DOM.** Two things to check
when you upgrade:

- **Scoped styling of overlays no longer applies.** If you style `.pl-dialog__*` or
  `.pl-drawer__*` from an ancestor selector, that rule now misses. Pass `className`
  and select on it instead (it rides the `.pl-dialog` / `.pl-drawer` element itself) —
  which also targets only the overlay you meant.
- **Tests asserting DOM position.** Overlays are now children of `<body>`, not of the
  component that rendered them; queries scoped to a container won't find them.

Event handlers, context, focus trap, Esc/backdrop close, and body scroll-lock are all
unchanged — React portals keep events and context flowing through the React tree.
