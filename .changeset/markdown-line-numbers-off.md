---
"@protolabsai/ui": patch
---

`Markdown`: default `lineNumbers` to `false`. streamdown 2.5 defaults it to `true` and renders the line-number gutter purely via `before:` Tailwind utilities with no `data-streamdown` hook — so the DS can theme neither the gutter nor the classes (consumers deliberately don't scan `node_modules/streamdown` into Tailwind), and every code block rendered with an unstyled gutter that shoved the code sideways. The DS now overrides the default off; pass `lineNumbers` explicitly to opt back in. Closes #376.
