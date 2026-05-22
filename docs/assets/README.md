# Assets

Brand binary assets — logos, icons, marketing artwork. These are the source files; consumers (Payload's marketing site, READMEs, social, slides) reference them.

For the usage rules — *which mark on which surface, what padding, what background* — see [reference/visual-identity.md](../reference/visual-identity.md).

## What's here

```
assets/
└── brand/
    ├── readme-banner.png        1250×333 — CURRENT README banner (neon)
    ├── protolabs-icon-neon.png   945×945 — CURRENT icon (neon-violet glow)
    ├── protolabs-logo.svg        400×80  — flat wordmark + icon (small-size sibling)
    ├── protolabs-icon.svg        256×256 — flat icon (small-size sibling)
    ├── protolabs-icon-256.png    256×256 — raster of the flat icon
    ├── protolabs-icon-512.png    512×512 — larger raster of the flat icon
    ├── readme-banner.svg        1200×330 — legacy flat banner (kept for fallback)
    └── favicon.svg               256×256 — flat icon, sized for favicon
```

The current studio mark is the **neon-violet treatment** (`readme-banner.png` + `protolabs-icon-neon.png`). The **flat treatments** are kept as **small-size siblings** — same mark, less detail loss when shrunk under ~64px. See `reference/visual-identity.md` for the per-surface usage table.

## Adding a new asset

- Source format is **SVG** unless there's a reason to use raster. Raster only for places that require it (PNG fallbacks, social cards, etc.).
- Document the usage rule in [`reference/visual-identity.md`](../reference/visual-identity.md) before committing — assets without a usage rule become drift.
- Filenames are lowercase-hyphenated, semantically named (`protolabs-icon-512.png`, not `logo3.png`).

## License

Assets are part of the studio-brand repo, MIT-licensed. Forks can use the patterns; do not pass off our wordmark as your own brand.
