---
"@protolabsai/ui": patch
---

`<Markdown>`: stop rendering currency amounts as LaTeX. remark-math's single-`$` inline math meant two `$` amounts in one paragraph ("$180M … $600M") parsed the span between them as math. The DS now escapes a `$` before a digit by default (a currency guard consumers couldn't apply themselves, since the `remarkPlugins` prop only appends). Genuine `$x^2$` inline math and `$$…$$` display math are untouched. New `math` prop as the escape hatch: `math={{ singleDollar: false }}` for strict `$$…$$`-only math, or `math={{ currencyGuard: false }}` for raw remark-math behavior. Closes #456.
