---
"@protolabsai/ui": minor
"@protolabsai/ui-css": patch
---

Input: add an optional `onClear` clear affordance on the `.pl-input-affix` contract.

`Input` gains `onClear?: () => void` and `clearLabel?: string` (default "Clear"). When `onClear` is set, a trailing `type="button"` clear control (`.pl-input-affix__btn`) renders inside the field's right padding with a DS-owned inline X glyph — no icon-package dependency, so it works in plugin iframes. It composes with `icon` (both `.pl-input--with-icon` and `.pl-input--with-trailing` apply), never submits an enclosing form, and follows the input's `disabled` state. Bare and icon-only `Input` output is unchanged.

The shared trailing-button styling now guarantees a ≥24×24 target (WCAG 2.5.8), dims when disabled, and uses `var(--pl-color-focus)` for its focus-visible ring (previously `var(--pl-color-border-strong)`).
