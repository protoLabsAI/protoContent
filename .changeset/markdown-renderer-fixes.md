---
"@protolabsai/ui": patch
---

markdown: fixes to the 0.48.0 renderer after reviewing it against streamdown's real output.

- **Chrome layout** — streamdown positions its action buttons with Tailwind utilities that are inert in a non-Tailwind DS, so code/table/image/mermaid copy·download·fullscreen buttons fell out of place. Re-pin every action cluster; one broad `button:not([data-streamdown="link"])` rule themes any chrome button.
- **Links** — streamdown renders links as `<button>` when its safety gate is on, whose UA chrome showed through as a box. Reset it so links read as links (covers footnote refs/backrefs).
- **Math** — streamdown bundles no math; wire `remark-math` + `rehype-katex` into the defaults (spreading streamdown's own defaults back so GFM survives). `katex/dist/katex.min.css` stays opt-in for glyphs.
- **Mermaid off by default** — fences render as a themed code block (mermaid is the heaviest dep and can lock up the tab on re-render / failed render). Opt into live diagrams with the new `renderMermaid` prop.
- **Chat-sensible defaults** — chrome `controls` are copy-only (download + fullscreen off — fullscreen opens a portal the DS can't theme); the external-link confirm gate is off (links open in a new tab; XSS hardening is separate and stays on). All overridable.
