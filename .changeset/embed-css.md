---
"@protolabsai/ui-css": minor
---

Add `@protolabsai/ui-css/styles/embed.css` — zero-specificity themed defaults for the UNSTYLED elements inside a sandboxed frame (html/body, input/select/textarea + :focus-visible, button + :hover, a, table/th/td), ported from the protoAgent artifact shell's `DEFAULTS`. Every selector is wrapped in `:where()` so any author rule in the frame outscores it, and every value is a `--pl-*` token (no literal colours), so the frame's live `--pl-*` snapshot from `@protolabsai/design/embed` drives the whole look in either theme. It also sets `:where(:root){color-scheme:light dark}`, which a `[data-theme]` force or the snapshot's own `color-scheme` overrides.

It is OPT-IN — `styles.css` deliberately does NOT `@import` it, so its element defaults never leak into a host app that only wants the `.pl-*` classes. Consumers embed it on purpose via `@protolabsai/ui-css/styles/embed.css` (the existing `./styles/*` export). Paired with a new `Foundations/Embedded frames` Storybook story that renders plain markup in a sandboxed `srcdoc` iframe themed by `themeTokenSnapshot` + `snapshotToCss` + embed.css, beside the same form built with DS classes.
