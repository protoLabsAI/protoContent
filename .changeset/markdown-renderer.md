---
"@protolabsai/ui": minor
---

markdown: add `Markdown` — a brand-styled streaming-markdown renderer for AI output (`@protolabsai/ui/markdown`, also re-exported from `./ai`). Wraps [streamdown](https://github.com/vercel/streamdown) (streaming-hardened markdown, Shiki code highlighting, Mermaid, KaTeX, GFM) and themes **both** the prose and streamdown's interactive chrome — code copy/download, the table action bar + fullscreen, mermaid actions — to `--pl-*` via streamdown's stable `[data-streamdown="…"]` hooks. No Tailwind reliance, so consumers drop hand-rolled `.markdown` CSS and direct streamdown use; the chrome now reads as the DS quiet icon button instead of bare floating boxes (#297).

`streamdown` is an **optional peer** — install it where you render markdown; its engine (Shiki + Mermaid + KaTeX, the heaviest dep in the tree) only loads for the `./markdown` entry, so plain `Message`/`Conversation` consumers don't pay for it. Math (`katex/dist/katex.min.css`) and the streaming token-fade (`streamdown/styles.css`) stay opt-in stylesheets. Code wells render the dark Shiki palette in both themes; pass `shikiTheme` to change. Closes #298 (and folds in #297).
