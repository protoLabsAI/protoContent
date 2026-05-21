# Assets

Brand binary assets — logos, icons, marketing artwork. These are the source files; consumers (Payload's marketing site, READMEs, social, slides) reference them.

For the usage rules — *which mark on which surface, what padding, what background* — see [reference/visual-identity.md](../reference/visual-identity.md).

## What's here

```
assets/
└── brand/
    ├── protolabs-logo.svg          400×80  — wordmark + icon (primary)
    ├── protolabs-icon.svg          256×256 — just the icon
    ├── protolabs-icon-256.png      256×256 — raster of the icon
    ├── protolabs-icon-512.png      512×512 — large raster of the icon
    ├── readme-banner.svg          1200×330 — README banner
    └── favicon.svg                 256×256 — same as icon, sized for favicon
```

## Adding a new asset

- Source format is **SVG** unless there's a reason to use raster. Raster only for places that require it (PNG fallbacks, social cards, etc.).
- Document the usage rule in [`reference/visual-identity.md`](../reference/visual-identity.md) before committing — assets without a usage rule become drift.
- Filenames are lowercase-hyphenated, semantically named (`protolabs-icon-512.png`, not `logo3.png`).

## License

Assets are part of the studio-brand repo, MIT-licensed. Forks can use the patterns; do not pass off our wordmark as your own brand.
