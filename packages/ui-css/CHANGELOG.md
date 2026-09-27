# @protolabsai/ui-css

## 0.62.1

### Patch Changes

- Updated dependencies [4eca8bb]
- Updated dependencies [9cdbba0]
  - @protolabsai/design@0.10.0

## 0.62.0

## 0.61.0

### Minor Changes

- 17a4f4e: ThemePanel: theme families with a preset gallery, replacing the 12 single-mode presets with 28 families that each ship a dark AND a light variant.

  The old presets were each tuned for one mode, but the panel's light/dark toggle kept a preset's overrides and swapped only the base under them. So every non-default preset broke on toggle: Amber's link text went to 1.56:1 on the light ground, and Stone Light's links went to 2.05:1 on the dark one. Several also failed at rest. Teal's button text was 2.38:1, and Ocean's hover was 2.68:1. Amber, Ocean and Rose sat within 2–7° of hue of the warning, info and error status colors. And the accent swaps left the brand gradient ending on indigo.
  - **Families** (`THEME_FAMILIES`, `ThemeFamily`). The toggle now moves to the active family's other variant and carries any tokens you edited across. The persisted blob gains an optional `preset` (the family id). `applyStoredTheme` and hosts that read only `mode` + `overrides` are unaffected.
  - **Gallery.** The preset `<select>` is replaced by a Presets / Customize view switch. Presets shows grouped tiles (protoLabs, Classics, Moods, Saved), each previewing the variant for the current mode, with the active tile marked (and "edited" once you change a token).
  - **28 families.** The protoLabs group (12) fixes the existing presets and adds Graphite, Plum and Forest; Walnut now pairs with the former Stone Light. Classics (10): Nord, Dracula, Solarized, Gruvbox, Catppuccin, Rosé Pine, Tokyo Night, One, Everforest, Kanagawa. Moods (6): Phosphor, Paper, Turf, Synthwave, Abyss, Sakura.
  - **A shipping bar** (`auditThemeFamily`, `auditThemeVariant`). The unit suite checks every variant for:
    - WCAG AA text pairs, and 3:1 for accent, focus, status and chart colors;
    - surface ramp order and hover direction;
    - accent/status separation;
    - completeness: an accent swap must also set the gradient and chart series 1.

    A family only answers for the pairs it overrides, and both stock bases clear the bar themselves (the light tokens are fixed in this release; see the `@protolabsai/design` changeset).

  - `themeFamilyBlob(id, mode)` returns the `{mode, overrides, preset}` blob for hosts that store a theme per agent or user. `ThemePanel` also accepts `families` alongside `presets`.

  `BUILTIN_PRESETS` is kept but now derived: two entries per family. The 11 variants that existed as presets keep their old ids (`pl-dark`, `pl-light`, `steel`, `walnut`, `stone-light` → Walnut light, `midnight`, `amber`, `teal`, `rose`, `ocean`, `claudia`), so existing lookups still resolve, now to the contrast-fixed values. New variants use `<family>-dark` / `<family>-light`.

### Patch Changes

- Updated dependencies [17a4f4e]
  - @protolabsai/design@0.9.2

## 0.60.2

### Patch Changes

- 92f6149: Stop a narrow markdown table column collapsing to one character per line.

  `.pl-markdown` sets `overflow-wrap: anywhere`, which is right for prose — it stops a long
  URL blowing out a chat bubble — but it **inherits into table cells**, and unlike
  `break-word` it participates in min-content sizing: it tells the browser a cell may be one
  character wide.

  With `table-layout: auto` and `width: 100%`, the auto layout algorithm distributes width by
  what each column demands. A column of short ids demanded 1ch, so it was starved while the
  prose column took the rest, and `bd-r5g` rendered as "bd / - / r5 / g" — one character per
  line, worse the shorter the identifier, which is exactly the column you need to read.

  Table cells now re-declare `overflow-wrap: break-word`. Long content still wraps, but
  min-content stays at the longest unbreakable token, so a narrow column reserves its own
  width. Genuinely wide tables are unaffected — the wrapper's last child already owns
  `overflow-x: auto`.

  The regenerated `plugin-kit.css` bundle carries the same rule, and a test asserts it in
  both, since the bundle is generated and silently drifts.

## 0.60.1

## 0.60.0

### Minor Changes

- 76046fc: Split the component stylesheet into `@protolabsai/ui-css` — a CSS-only package with no React.

  `@protolabsai/ui` declares `react`/`react-dom` as peer dependencies and carries 15 runtime
  dependencies (Radix ×3, dnd-kit ×3, framer-motion, streamdown ×2, rehype-katex, remark-math,
  culori, `@types/react*`). npm 7+ auto-installs peers, so a project that imported the library
  **only for `styles.css`** still got `react`, `react-dom`, `scheduler` and all 15 in its tree.
  That is what broke protoAgent's Astro marketing site — a project with no React anywhere — on
  `npm ci` (protoAgent#2875), masked for months because the deploy used `npm install`.

  The `.pl-*` classes never needed any of it. They now ship from `@protolabsai/ui-css`, whose
  only dependency is the zero-dependency `@protolabsai/design`. A CSS-only consumer installs two
  packages and no React:

  ```css
  @import "@protolabsai/design/css";
  @import "@protolabsai/ui-css";
  ```

  **Nothing breaks for React consumers.** `@protolabsai/ui/styles.css` is unchanged as an export
  and now forwards to the new package, which `@protolabsai/ui` depends on. The CSS both paths
  load is byte-identical — verified by building `apps/cockpit` before and after the split and
  diffing the emitted stylesheet (105,953 bytes, identical). The generated
  `@protolabsai/ui/plugin-kit.css` is byte-identical too; its generator now reads the partials
  from `@protolabsai/ui-css`, and its published export path is unchanged.

  The two packages are a `fixed` changesets group, so they always version together.

  **One deliberate narrowing.** `@protolabsai/ui/styles.css` held 16 relative `@import
"./styles/*.css"` rules, which any relative-URL resolver could follow — including a plain
  `<link>` to a served copy of that directory. It is now a single bare specifier, which needs a
  bundler. Every consumer of that path already runs one, but a resolver-less pipeline pointing
  at it would now load nothing rather than everything. `@protolabsai/ui/plugin-kit.css` (the
  flattened no-build bundle, unchanged) remains the supported target for those consumers.

  Also adds the `repository`/`homepage`/`bugs` fields that were missing from **every** published
  manifest here — `npm view @protolabsai/ui repository` returned nothing, so there was no path
  from an installed package back to this repo.

  Closes #495.
