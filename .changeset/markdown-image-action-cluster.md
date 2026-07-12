---
"@protolabsai/ui": minor
---

`<Markdown>` images get a top-right action cluster — **download**, **fullscreen**, **open in new tab** — hover/focus-revealed (always visible on touch), gated per-surface by the new `imageControls` prop (all on by default), closing the documented "image download isn't part of `controls`" asymmetry (upstream protoAgent#1960).

The kit now owns image rendering: an internal `MarkdownImage` replaces streamdown's built-in image component (preserving the stable `data-streamdown="image-wrapper"/"image"/"image-fallback"` hooks and the load-error → fallback behavior, and porting the built-in download's fetch→blob→save semantics with a `window.open` fallback). Fullscreen opens the new **`Lightbox`** export in `@protolabsai/ui/overlays` — a lean body-portaled image overlay (image at up to 96vw × 96vh, Esc/backdrop/× close, focus trap, scroll lock) styled by globally-loaded `pl-*` rules, so it works from inside the markdown scope where streamdown's own fullscreen chrome couldn't be themed.
