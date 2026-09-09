# @protolabsai/ui-css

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
