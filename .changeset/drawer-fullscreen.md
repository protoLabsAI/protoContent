---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

Add an opt-in `fullScreen` prop to `Drawer` (boolean, default `false`). When set it adds the `pl-drawer--full` class and ignores `size`/`width` (no inline extent), turning a top/bottom sheet into a full-screen sheet — `100dvh` tall (with a `100vh` fallback), `max-height: none` to override the 85dvh cap, edge-to-edge (no border/radius), and padded by `env(safe-area-inset-*)` on all four sides so the head/foot clear a notch or home indicator while the body still scrolls. Omitted/`false` leaves markup byte-for-byte unchanged. No new tokens; a11y is unchanged (role=dialog, aria-modal, focus trap, Esc close) — because a full-screen sheet has no backdrop to tap, give it a `title` so it renders a close button.
