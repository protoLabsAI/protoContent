---
"@protolabsai/ui": minor
---

Add **Splash** + **BootGate** — boot-time brand surfaces extracted from the protoAgent + ORBIS consoles (both hand-rolled the same thing).

- **`Splash`** — full-screen brand bumper: logo slot + gradient wordmark + rise entrance. Self-dismisses with `holdMs`, exiting via an opacity fade (`fadeMs`, the ORBIS path) or the View Transitions API (`viewTransition`, the protoAgent path); `once` (a sessionStorage key) shows it a single time per tab session and skips automation. `gradient` (default on) flips the wordmark between the brand gradient and solid.
- **`BrandGradientDef`** — ships `#pl-brand-gradient` (the `--pl-gradient-brand` stops) so a slotted SVG logo can `fill="url(#pl-brand-gradient)"` to match the wordmark (CSS can't gradient a slotted SVG from outside).
- **`BootGate`** — cold-start shell: mark + spinner + title + detail + optional action. The host owns the stage/progress logic.

All slot-driven (icon-agnostic) and `--pl-*` themed, so they white-label. New export `@protolabsai/ui/splash`.
