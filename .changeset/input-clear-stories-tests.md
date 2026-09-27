---
"@protolabsai/ui": patch
---

Input: add clear-affordance (`onClear`) Storybook stories and DOM regression tests.

Adds five `Input` stories under Components/Forms — bare, icon-only, clearable, icon + clear, and disabled + clear — all rendering the real component. Locks the behavior with `ui/src/__tests__/input-clear.test.mjs` (node --test + happy-dom): the `.pl-input--with-icon` / `.pl-input--with-trailing` modifiers, the `type="button"` clear control and its accessible name (default + `clearLabel` override), a single `onClear` per click with no enclosing-form submit, the disabled clear button following the input, and a regression check that bare and icon-only markup are unchanged. Stories/tests only; no runtime or CSS change.
