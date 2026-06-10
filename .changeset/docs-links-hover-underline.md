---
"@protolabsai/vitepress-theme": patch
---

Doc links no longer show a persistent underline. VitePress hard-codes `text-decoration: underline` on `.vp-doc a`; the theme now paints the decoration transparent at rest and reveals it on hover (via `text-decoration-color`, so the underline box stays put — no layout shift).
