---
"@protolabsai/design": minor
"@protolabsai/ui": patch
---

Add theme-invariant measure (width) tokens for max-widths of columns and text: `--pl-measure-narrow` (288px — list/sidebar columns, in-list empty states, compact cards), `--pl-measure-base` (480px — readable ~65ch text column at the 14px base size, dialogs, form columns) and `--pl-measure-wide` (720px — wide reading column, long-form content). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new vars.
