# @protolabsai/ui

protoLabs.studio React component library. Every primitive is className-only over the [`@protolabsai/design`](../design-system/) tokens (`--pl-*`), so it inherits the locked brand and restyles for free when a token changes. Documented in Storybook.

## Components (v1)

`Button` · `Badge` (status) · `Card` · `Stat` · `Eyebrow` — extracted from the marketing site's primitives. More land here as the site + other sites need them.

## Use

```tsx
import "@protolabsai/design/css"; // tokens + base layer (once, at root)
import "@protolabsai/ui/styles.css"; // component styles (once, at root)
import { Button, Badge, Card, Stat, Eyebrow } from "@protolabsai/ui";
```

### Stylesheet only, no React

The `.pl-*` classes live in [`@protolabsai/ui-css`](../ui-css/), which has no React
and no runtime deps beyond the tokens. A project that never renders the components
should depend on that directly and skip this package entirely:

```css
@import "@protolabsai/design/css";
@import "@protolabsai/ui-css";
```

`@protolabsai/ui/styles.css` keeps working — it forwards to the same file — but it
drags `react`, `react-dom` and 15 runtime deps into a tree that has no use for them.

## Storybook

```bash
pnpm --filter @protolabsai/ui storybook        # dev workbench → http://localhost:6006
pnpm --filter @protolabsai/ui build-storybook  # static site → packages/ui/storybook-static/
```

Sidebar: **Foundations** (colors, type, geometry — rendered from the live tokens) + **Components**. The canvas uses the real dark ground because Storybook imports `@protolabsai/design/css`.
