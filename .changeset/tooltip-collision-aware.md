---
"@protolabsai/ui": minor
---

`Tooltip` is now collision-aware. It was a CSS-only bubble (`pl-tip`, absolutely positioned, no portal) that clipped when its trigger sat near a viewport edge — e.g. a button in the corner of a utility bar. It's now backed by Radix Tooltip: portaled, with `side` as the *preferred* edge that auto-flips/shifts to stay on screen (`collisionPadding`), matching the collision behavior `Popover` already had.

- Same default API (`label`, `side`, `children`) — drop-in. New optional props: `align`, `sideOffset`, `collisionPadding`, `delayDuration`.
- Self-contained: no app-root `TooltipProvider` required (each instance scopes its own).
- The trigger wraps `children` in a span, so it anchors any child — **including disabled buttons** (which don't emit pointer events themselves), which the old version couldn't.
- An empty `label` now renders the child bare instead of an empty bubble.

Adds `@radix-ui/react-tooltip` as a dependency.
