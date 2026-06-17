---
"@protolabsai/ui": minor
---

Two new form components, closing the gaps the setup-wizard audit surfaced (#254, #255):

- **`FormField`** — label + an arbitrary control (`Select`, `Combobox`, password `Input`, an input with an adjacent `datalist`). `Field` renders its own input and can't host these; `FormField` slots `children` with an optional `hint` below, reusing the `pl-field` label styling so it matches `Field`.
- **`RadioCard` / `RadioCardGroup`** — a single-select set of pressable cards (optional icon + title + blurb) in an auto-fit grid (`min` sets the column floor). Active state uses `--pl-color-accent`. For option pickers where plain radios are too small — runtime/persona choosers, plan tiles.
