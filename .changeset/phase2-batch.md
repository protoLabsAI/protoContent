---
"@protolabsai/ui": minor
---

Phase-2 Tier-1 components — four common gaps, all token-driven (theme + light-mode for free):

- **`Accordion` / `AccordionItem`** (`/navigation`) — vertical disclosure stack; uncontrolled (`defaultOpen`) or controlled (`open` + `onOpenChange`); ARIA `expanded`/`region`, rotating chevron, `disabled`.
- **`Progress`** (`/data`) — determinate or `indeterminate` bar; `status` tints the fill (default = brand accent); optional `label` + `showValue` caption; `role="progressbar"`.
- **`RadioGroup` / `Radio`** (`/forms`) — context-driven group owning `value` / `name` / change; mirrors the Checkbox/Switch label pattern; `role="radiogroup"`.
- **`Alert`** (`/data`) — inline status banner (icon + title/body, optional `action` + dismiss); the persistent counterpart to the transient Toast and the prose Callout; `role="alert"` for warning/error.
