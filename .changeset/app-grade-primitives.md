---
"@protolabsai/design": minor
"@protolabsai/ui": minor
---

Add app-grade component primitives (and the tokens they need) so studio dashboards stop hand-rolling the same chrome.

**`@protolabsai/design` — new semantic surface/overlay tokens** (dark-first, authored semantically so a future light theme can reassign them without touching component CSS):

- `--pl-color-bg-subtle` — one step above raised; table stripes, list hover targets.
- `--pl-color-bg-hover` — interactive hover wash on raised/ground surfaces.
- `--pl-color-overlay` — modal / drawer scrim.
- `--pl-shadow-popover` — the one UI shadow family (visual-identity reserves shadows for popovers/command palette/dialogs/drawers/toasts).

**`@protolabsai/ui` — new components**, all className-only over `--pl-*`, theme-ready, with `prefers-reduced-motion` guards:

- Overlays & feedback: `Dialog`, `ConfirmDialog`, `Drawer`, `ToastProvider` + `useToast`, `Tooltip`.
- Data & status: `Table`/`THead`/`TBody`/`Tr`/`Th`/`Td`, `StatusDot`, `Spinner`, `ScrollArea`.
- Form controls: `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`.

No app adoption in this release — these are staged for protoAgent / protoWorkstacean to consume in a later round.
