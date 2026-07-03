---
"@protolabsai/ui": patch
---

`Markdown`: restore code-block syntax highlighting under streamdown 2.5.

streamdown 2.5 removed its built-in Shiki highlighter (the plugin moved to the separate `@streamdown/code` package) and dropped the old `.shiki` DOM wrapper. `<Markdown>` only passed `shikiTheme`, which does nothing without a code plugin — so every consumer rendered code as raw, uncoloured spans (`--sdm-c: inherit`). protoLabsAI/protoAgent#1624.

- **Wire the highlighter.** `<Markdown>` now builds `@streamdown/code`'s Shiki plugin from `shikiTheme` (streamdown reads the plugin's `getThemes()` over the prop, so a consumer's `shikiTheme` still takes) and passes it via `plugins`. `@streamdown/code` is a new **optional peer** alongside `streamdown` — install both: `npm i streamdown @streamdown/code`. Shiki lazy-loads one grammar chunk per language on demand, so it never lands in the initial bundle.
- **Fix the token CSS.** Replaced the dead `.shiki` rule with selectors matching streamdown 2.5's real token DOM (`[data-streamdown="code-block"] code span`, reading `--sdm-c` / `--shiki-dark`). Now **theme-aware**: the code well tracks `--pl-color-bg-inset` (dark `#060608` / light `#eef0f4`), so tokens use Shiki's light palette in light themes and the dark palette in dark — the old force-dark rule would have painted near-white tokens on the light well.

Live Mermaid (`renderMermaid`) is broken the same way in 2.5 and additionally needs the `@streamdown/mermaid` plugin — tracked separately; it stays off by default.
