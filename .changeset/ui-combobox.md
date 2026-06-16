---
"@protolabsai/ui": minor
---

forms: add `Combobox` — a datalist-backed type-or-pick text input. Unlike `Select`, free text stays valid (the `options` are suggestions, not a membership constraint), so it replaces the raw `<input list> + <datalist>` pattern consumers hand-roll for model/alias pickers. Controlled via `value` / `onValueChange`; the datalist id is generated internally. Closes #240.
