# Assets

Brand binary assets — logos, icons, marketing artwork. These are the source files; consumers (Payload's marketing site, READMEs, social, slides) reference them.

For the usage rules — *which mark on which surface, what padding, what background* — see [reference/visual-identity.md](../reference/visual-identity.md).

## What's here

```
assets/
└── brand/
    ├── readme-banner.png         1250×333 — CURRENT README banner (neon)
    ├── protolabs-icon-neon.png    945×945 — CURRENT icon (neon-violet glow)
    ├── protolabs-icon-outline.svg 256×256 — outline-only (content-adjacent sibling)
    ├── protolabs-logo.svg          400×80 — flat wordmark + icon (small-size sibling)
    └── readme-banner.svg         1200×330 — legacy flat banner (kept for fallback)
```

Three weights of the same mark:
- **Neon** (`readme-banner.png` + `protolabs-icon-neon.png`) — large-format brand presence.
- **Flat** (`protolabs-logo.svg`) — the wordmark lockup; small-size sibling where neon detail vanishes under ~64px.
- **Outline** (`protolabs-icon-outline.svg`) — content-adjacent sibling; no visual weight, sits next to text. **The standalone icon mark — favicon, in-app, inline-with-text — is the outline, on a transparent ground. No violet-square/white-robot variant.**

See `reference/visual-identity.md` for the per-surface usage table.

## Adding a new asset

- Source format is **SVG** unless there's a reason to use raster. Raster only for places that require it (PNG fallbacks, social cards, etc.).
- Document the usage rule in [`reference/visual-identity.md`](../reference/visual-identity.md) before committing — assets without a usage rule become drift.
- Filenames are lowercase-hyphenated, semantically named (`protolabs-icon-outline.svg`, not `logo3.png`).

## License

Assets are part of the studio-brand repo, MIT-licensed. Forks can use the patterns; do not pass off our wordmark as your own brand.
