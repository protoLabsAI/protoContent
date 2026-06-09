---
"@protolabsai/ui": minor
---

Add the **standard changelog marketing layout** to `@protolabsai/ui/marketing` — a themed release timeline (modeled on the ORBIS/protoAgent marketing changelog), encoded over `--pl-*` tokens so it themes for free in both modes and white-labels.

- **`Changelog`** (timeline `<ol>` with a spine) → **`ChangelogEntry`** (`version`, `date`, `latest`, `href` — accents the dot + version pill for the latest release) → **`ChangelogChange`** (one line; flat em-dash for **user-facing** notes, or a `tag` of `added`/`changed`/`fixed`/`removed` for a **technical** changelog — same layout, two registers).
- Latest-release accent uses `--pl-color-accent` (lavender on dark, indigo on light); change-type tags use the status hues.

Storybook page `Components/Marketing/Changelog` renders both the user-facing and technical variants — the user-facing changelog surface for the docs/marketing site.
