---
"@protolabsai/design": minor
---

Add a radius scale beside the unchanged base `--pl-radius: 4px`: `--pl-radius-md` (6px, cards/panels), `--pl-radius-lg` (8px, dialogs/drawers/popovers), `--pl-radius-xl` (12px), and `--pl-radius-pill` (999px, badges/avatars/pills — never on rectangles). 12px is sanctioned only as `--pl-radius-xl` on large overlays (full-screen sheets, launcher panel). The Tailwind preset now exposes `borderRadius` `md`/`lg`/`xl`/`full` beside `DEFAULT`. Radius is theme-invariant — none of these vars appear in the light / `[data-theme]` blocks.
