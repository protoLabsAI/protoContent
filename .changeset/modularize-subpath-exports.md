---
"@protolabsai/ui": minor
---

**Restructure into domain modules with subpath exports.** The 1,300-line `index.tsx` / 1,500-line `styles.css` monolith is split into focused domain modules, each its own entry point.

**BREAKING (import paths):** there is no longer a root `@protolabsai/ui` barrel. Import from the domain:

```diff
- import { Button, Dialog, AppShell } from "@protolabsai/ui";
+ import { Button } from "@protolabsai/ui/primitives";
+ import { Dialog } from "@protolabsai/ui/overlays";
+ import { AppShell } from "@protolabsai/ui/app-shell";
```

Subpaths: `primitives` (Button, Badge, Card, Eyebrow, Empty, Divider, Callout, Kbd, TextLink, `Status`), `layout` (Container, Section, Stat, Stats, Row), `marketing` (Hero, Lead, GradientText, Steps, Checks, Deliverables, PostList, Prose…), `navigation` (Tabs, Board, PanelHeader), `forms` (Field, Input, Textarea, Select, Switch, Checkbox), `overlays` (Dialog, ConfirmDialog, Drawer, Toast, Tooltip), `data` (Table, StatusDot, Spinner, ScrollArea, Skeleton), `menu` (Menu + parts), `app-shell` (SurfaceRail, MobileNav, AppShell).

- **No behavior change** — every component's API and output is identical (75/75 exports preserved); only the import path moves.
- Internal helpers (`cx`, `useFocusTrap`, etc.) are now genuinely private (no `exports` entry).
- **CSS unchanged for consumers** — still one `import "@protolabsai/ui/styles.css"`; internally it's an `@import` barrel over per-domain partials.
- In-repo consumers (the marketing site + cockpit) and the Storybook stories are migrated to the subpaths in this change.
