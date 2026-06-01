# How-to: Brand a VitePress site

Any studio VitePress docs site should pull its styling from
[`@protolabsai/vitepress-theme`](https://github.com/protoLabsAI/protoContent/tree/main/packages/vitepress-theme),
not from a hand-rolled `custom.css`. The theme maps every VitePress `--vp-*`
variable to a [`@protolabsai/design`](https://github.com/protoLabsAI/protoContent/tree/main/packages/design-system)
`--pl-*` token, so **the whole studio is styled from one source**. Change a token,
every docs site restyles. No per-repo color drift.

This is the same theme `protoContent`'s docs use (the site you're reading).

## Adopt it

```bash
pnpm add -D @protolabsai/vitepress-theme @protolabsai/design vitepress
```

> Until the theme is published to a registry, depend on it via the workspace
> (`"@protolabsai/vitepress-theme": "workspace:*"`) or a git/file reference.

**`docs/.vitepress/theme/index.ts`** — replace your theme with the one-liner:

```ts
import theme from "@protolabsai/vitepress-theme";
export default theme;
```

**`docs/.vitepress/config.mts`** — force the dark, brand-first ground:

```ts
import { defineConfig } from "vitepress";

export default defineConfig({
  appearance: "force-dark",
  // …your existing nav / sidebar / title
});
```

Delete the old `custom.css` color block. That's the whole conversion.

## What you get

| VitePress var | → token |
|---|---|
| `--vp-c-bg` / `-alt` / `-soft` / `-mute` | the dark ground |
| `--vp-c-brand-1` / `-2` / `-3` | brand lavender / indigo |
| `--vp-c-text-1` / `-2` | `--pl-color-fg` / `-fg-muted` |
| `--vp-c-divider`, `--vp-c-border` | `--pl-color-border` |
| `--vp-font-family-base` / `-mono` | Geist / Geist Mono |
| `--vp-home-hero-name-background` | `--pl-gradient-brand` |
| buttons, code-block bg | brand tokens |

The dark ground is pinned (docs are dark-first like the marketing site); the
brand accent flows live from the tokens.

## Keep repo-specific components

If your site has its own components (e.g. homelab's `.service-grid`), keep them
in a local `custom.css` imported *after* the theme — but reference `--pl-*` /
`--vp-*` vars for colors so they inherit brand changes:

```ts
import theme from "@protolabsai/vitepress-theme";
import "./local.css"; // repo-specific layout/components only — no hardcoded colors
export default theme;
```

## Deploy to GitHub Pages

The `protoContent` repo's [`docs.yml`](https://github.com/protoLabsAI/protoContent/blob/main/.github/workflows/docs.yml)
is a copy-paste starting point: build with `vitepress build docs`, publish with
`actions/upload-pages-artifact` + `actions/deploy-pages`. Enable Pages with the
Actions source (`gh api -X POST repos/<org>/<repo>/pages -f build_type=workflow`),
and set `base` to `/<repo>/` (project Pages) or `/` (custom domain).

## Why this exists

Before the shared theme, each repo hand-rolled its colors and drifted —
homelab-iac's docs shipped **cyan**, off the brand accent entirely. Token-sourced
theming means there's one place to change the brand, and every site follows.

## See also

- `@protolabsai/vitepress-theme` — the package + its README
- `@protolabsai/design` — the token source (`--pl-*`)
- The Storybook (`storybook.protolabs.studio`) — the same tokens, for components
