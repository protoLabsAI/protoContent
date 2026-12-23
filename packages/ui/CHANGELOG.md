# @protolabsai/ui

## 0.79.2

### Patch Changes

- e4c818f: pluginView: the bearer token is no longer posted to an iframe at targetOrigin `"*"`. A view rendered from `srcDoc`, or whose `url` can't be resolved to an origin (empty or unparseable), now receives `protoagent:init` and `protoagent:theme` with `type` and `theme` only. `protoagent:init` to a resolved origin still carries the token to that exact origin. `protoagent:theme` (the live re-theme) never carries the token, since no receiver reads it there; plugin-kit keeps the token from `init`.
  - @protolabsai/ui-css@0.79.2

## 0.79.1

### Patch Changes

- 2ccc8e8: plugin-kit: accept `protoagent:init`, `protoagent:theme`, `protoagent:event` and `protoagent:state` messages only from the host frame. The message must come from `window.parent` (`e.source`), and `e.origin` must be either the page's own origin or one of the console origins the protoAgent server allows (`tauri://localhost`, `http://tauri.localhost`, or `http(s)://localhost` / `127.0.0.1` on any port), so the protoAgent desktop app (a `tauri://localhost` console framing `http://127.0.0.1:<port>` plugin pages) keeps working. Messages from any other window or origin, including an opaque `"null"` origin, are ignored, so they can no longer set the bearer token or theme, inject bus events, or answer a pending getState/setState request. Theme values are restricted to inert CSS values (no `url(…)`/`image-set(…)`/`src(…)`, no `;`, braces or escapes), and `--pl-*` passthrough keys must be plain custom-property names. Outbound posts (`protoagent:ready`, bus messages, state requests) now target the parent's origin when it is readable, falling back to `"*"` when the parent is cross-origin (as in the desktop app) or reads `"null"`.
  - @protolabsai/ui-css@0.79.1

## 0.79.0

### Minor Changes

- 9fe666e: PromptInput: numbered, toned, openable attachments. `PromptAttachment` gains optional `number` (a leading `.pl-prompt__chip-num` badge), `meta` (trailing mono detail), `tone: "info" | "warning"` with a required visible `status`, `label` (accessible name) and `inert`. A new `onOpenAttachment(id)` prop turns each non-inert chip body into a `button.pl-prompt__chip-open`. With `onRemoveAttachment`, Delete/Backspace on a focused chip control removes the chip (`aria-keyshortcuts`), and focus moves to the next chip's ✕, else the previous chip's ✕, else the field. Plain attachments render as before (the ✕ now also carries `aria-keyshortcuts`). New CSS: `.pl-prompt__chip-num`, `-meta`, `-dot`, `-open`, `--info`, `--warning`.
- 713109e: Touch floor for text controls: under `@media (hover: none)`, text buttons (`.pl-btn`, every size), segmented tab pills (`.pl-seg`) and interactive chips (`button.pl-chip`, `a.pl-chip`) get a centred 44×44px `::after` hit area without changing their rendered size, plus transparent tap highlight, `touch-action: manipulation` and an `:active` press state. `.pl-select` (native Select and the DropdownSelect trigger) gets `min-height: 44px`. Hover-capable devices render exactly as before. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new rules.

### Patch Changes

- 1b55940: Declare `LICENSE` in the `files` field of `@protolabsai/ui` and `@protolabsai/ui-css`. npm already packed each package's LICENSE, so tarball contents are unchanged; the manifest now states it explicitly.
- Updated dependencies [1b55940]
- Updated dependencies [9fe666e]
- Updated dependencies [713109e]
  - @protolabsai/ui-css@0.79.0

## 0.78.1

### Patch Changes

- bbf00d3: The Empty `StartAligned` story now sizes its column with `--pl-measure-narrow` instead of a `calc()` on `--pl-space-12`.
- 486b14f: Add theme-invariant measure (width) tokens for max-widths of columns and text: `--pl-measure-narrow` (288px — list/sidebar columns, in-list empty states, compact cards), `--pl-measure-base` (480px — readable ~65ch text column at the 14px base size, dialogs, form columns) and `--pl-measure-wide` (720px — wide reading column, long-form content). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new vars.
- Updated dependencies [486b14f]
  - @protolabsai/design@0.15.0
  - @protolabsai/ui-css@0.78.1

## 0.78.0

### Minor Changes

- aa5f33b: `Empty` gets an `align?: "center" | "start"` prop (default `"center"`). `align="start"` adds the `.pl-empty--start` class for start-aligned, in-list empty states that sit where list rows would be. The default markup is unchanged, and `align` never reaches the DOM.
- 5d97e6e: Add the `.pl-empty--start` modifier: a start-aligned, in-list empty-state layout (`align-items: flex-start`, `text-align: start`, `padding-block: var(--pl-space-4)`) that overrides the centred `.pl-empty--slotted` scaffold when both classes are present. The `.pl-empty`, `.pl-empty__title` and `.pl-empty__desc` font sizes and the `.pl-empty` padding now use type-scale and spacing tokens (`--pl-font-size-sm`, `--pl-font-size-base`, `--pl-space-4`) instead of px/rem literals. Computed values are unchanged. Ships in the ui-css primitives partial and the no-build plugin kit.
- 8f3dc23: Progress gains a meter mode: `role="meter"` labels the track by its visible caption (`aria-labelledby`), clamps `aria-valuenow` to `[0, max]` and carries the real value in `aria-valuetext` (`valueText`, defaulting to "{value} of {max}" plus each mark). New `marks` draw aria-hidden `.pl-progress__mark` threshold ticks (token-coloured, 2px). Default Progress markup is unchanged.
- affb25b: SideNav: add `fit?: "fill" | "content"` (default `"fill"`, unchanged markup). `fit="content"` adds `pl-sidenav-wrap--fit-content`, so the collapsed ghost trigger hugs its label (`flex: 0 1 auto; max-width: 100%`) instead of stretching across a wide header, and still ellipsizes the label when the container is narrower. Tabs is unchanged.

### Patch Changes

- 9869e1a: Light-theme warning progress fill (`.pl-progress__fill--warning`) now uses `--pl-color-status-warning-fg`, so it clears WCAG 1.4.11 non-text contrast (3:1) on the progress track (4.82:1 on light `--pl-color-bg-inset`, up from 2.89:1; dark unchanged at 9.96:1). The progress caption now uses `--pl-font-size-xs` instead of a `12px` literal (value-equal). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
- 46e61dc: Add `--pl-color-status-warning-fg` (`status.warningFg`), a text-tone warning token that clears WCAG AA body-text contrast (≥4.5:1 on bg and bg-raised). Light: `oklch(0.52 0.11 94)` (5.50:1 on `#ffffff`, 5.13:1 on `#f6f7f9`); dark: `oklch(0.78 0.12 75)` (9.12:1). `--pl-color-status-warning` is unchanged — it stays the non-text accent for dots, borders, and badge tints. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new var.
- 2ec1d9d: Warning-coloured text now uses `--pl-color-status-warning-fg`, so light-theme warning text clears WCAG AA body-text contrast (SC 1.4.3; 5.50:1 on bg-raised, 5.13:1 on bg — up from 3.30:1 / 3.08:1). Applies to `.pl-badge--warning`, `.pl-changelog__tag--changed` and `.pl-toolcard__status--running`. Non-text uses (the badge/tag border tint, alert borders, dots, icons) stay on `--pl-color-status-warning`. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
- Updated dependencies [aa5f33b]
- Updated dependencies [5d97e6e]
- Updated dependencies [8f3dc23]
- Updated dependencies [9869e1a]
- Updated dependencies [affb25b]
- Updated dependencies [46e61dc]
- Updated dependencies [2ec1d9d]
  - @protolabsai/ui-css@0.78.0
  - @protolabsai/design@0.14.2

## 0.77.0

### Minor Changes

- 8723ebf: Add `FlowNode` + `FlowPort` to `@protolabsai/ui/data`: a presentational, renderer-agnostic graph-node card for node editors (Workflows Studio). Kind tag (agent / code / condition), per-status borders (running/gated/failed/done; skipped is dashed and muted), shape-coded port anchors (text circle, json diamond, branch triangle, control dashed circle) exposed via `data-port-anchor` for a renderer's handles, and a native toggle-button variant with `aria-pressed` and a composed accessible name when `onClick` is passed. Styles ship as `.pl-flownode*` / `.pl-flowport*` in the ui-css data partial and the no-build plugin kit; width overrides via `--pl-flownode-width`.

### Patch Changes

- Updated dependencies [8723ebf]
  - @protolabsai/ui-css@0.77.0

## 0.76.0

### Minor Changes

- 844d059: ThemePanel: `onChange(theme)` callback fires with the saved theme blob after every change, so hosts can track unsaved state.

### Patch Changes

- @protolabsai/ui-css@0.76.0

## 0.75.1

### Patch Changes

- Updated dependencies [3138c4b]
  - @protolabsai/ui-css@0.75.1

## 0.75.0

### Minor Changes

- 4659877: TabBar: `TabBarItem` gains an optional `ariaLabel` — an explicit accessible name for one tab. It is set as `aria-label` on the `role="tab"` element in the strip AND on the matching `role="menuitemradio"` row in the responsive collapsed switcher, so a badged tab can announce e.g. "Home, 3 new" in both places (the collapsed row's badge is aria-hidden, so the count was previously lost there). The visible label, the `Count` badge, the close button's `Close <label>` name and label-only typeahead are unchanged; without `ariaLabel` no `aria-label` attribute is rendered.

### Patch Changes

- @protolabsai/ui-css@0.75.0

## 0.74.1

### Patch Changes

- 51fc30e: TabBar `responsive`: double-clicking a tab in the expanded strip edits its name in place
  inside the tab again, as the non-responsive TabBar does. Since the collapsed switcher landed
  (#609) that double-click opened the shared full-width `.pl-tabbar__editor` row under the whole
  strip. The TabBar now tracks where a rename started: a double-click mounts the inline
  `EditableText` inside that tab (Enter/Escape return focus to the tab; if a resize collapses
  the strip mid-rename the edit ends without committing and focus moves to the visible
  switcher), while the "Rename…" item in the collapsed switcher's Manage submenu still uses the
  single shared editor. At most one rename input is mounted at a time. No CSS change.
- 5e12c42: ToolCardSummary: only the "· N failed" suffix is coloured red, not the whole label.
  A folded chip with one failure among many successes ("17 tools · 1 failed") used to
  render the entire text in `--pl-color-status-error`, which read as if the whole block
  had failed. The count now stays in the head's `--pl-color-fg-muted` (`--pl-color-fg`
  on hover), same as a successful chip, and the suffix is wrapped in a new
  `.pl-toolcard-summary__failed` span that carries `--pl-color-status-error`. The
  `.pl-toolcard-summary--error .pl-toolcard-summary__text` rule is removed. The span
  sits inside `.pl-toolcard-summary__text`, so ellipsis truncation still applies and the
  element's textContent — and the button's accessible name — is unchanged
  ("17 tools · 1 failed"). The aggregate ✕ status glyph is unchanged. Tokens only; the
  regenerated plugin-kit.css bundle carries the new rule.
- Updated dependencies [3281b82]
- Updated dependencies [408abf2]
- Updated dependencies [5e12c42]
  - @protolabsai/ui-css@0.74.1

## 0.74.0

### Minor Changes

- 9ee395a: TabBar: `TabBarItem.pinned` — a fixed first tab with no close, rename or drag, followed by a
  divider; listed first in the responsive menu and left out of Manage.

### Patch Changes

- Updated dependencies [bba252e]
- Updated dependencies [9ee395a]
  - @protolabsai/ui-css@0.74.0

## 0.73.0

### Minor Changes

- 072d909: AppShell: add an additive `onRailDoubleClick(side, e, id)` hook that fires once per native double-click on a rail icon (left/right/bottom, active or not), mirroring `onRailContextMenu`. A single click still runs `onSelect`; keyboard selection and drag are unaffected. The underlying `SurfaceRail` gains a matching `onDoubleClick(e, id)` prop, wired on both the plain and drag-to-reorder rail paths. Omit the prop for no double-click behaviour.
- 9832b0b: SideNav: add an additive `collapsed` prop that forces the compact ghost-trigger picker (radio DS `Menu`) at ANY container width, with no section rail. Previously the ghost trigger + radio Menu only appeared with `responsive` set AND the container under ~15rem; `collapsed` renders only that collapsed branch (plus the `header`) regardless of width, for layouts with no room for a rail (e.g. a wide modal header). The wrap gains `pl-sidenav-wrap--collapsed` (CSS: `.pl-sidenav-wrap--collapsed > .pl-sidenav__collapsed { display: flex }`), and `collapsed` wins over `responsive` when both are set. The whole preserved menu contract is reused verbatim — `aria-labelledby` trigger name (visible label + hidden context, WCAG 2.5.3/4.1.2), Radix roving focus / typeahead / Enter-Space-Escape-Home-End, focus return to the trigger on close, disabled/locked rows unselectable, group labels as `MenuLabel` headings. Non-breaking: omitting `collapsed` leaves both responsive and non-responsive output byte-identical.

### Patch Changes

- 9da0724: Docs + types: clarify that `TabItem.badge`, `SideNavItem.badge`, and `TabBarItem.badge` take a RAW value (a number or short string, e.g. `3` or `"New"`), never a `<Count>` element. `Tabs`/`SideNav`/`TabBar` wrap the value in `Count` themselves in the expanded strip/rail, and the collapsed responsive switcher menu renders the same raw value in its aria-hidden `.pl-menu__badge` slot — so passing a `<Count>` nested a pill inside a pill. Adds an exported `NavBadgeValue = string | number` documentation alias referenced by the JSDoc, and a note on `Count`. No runtime or CSS change; `badge` stays typed `ReactNode`, so this is non-breaking.
- Updated dependencies [9832b0b]
  - @protolabsai/ui-css@0.73.0

## 0.72.0

### Minor Changes

- c306683: Add an opt-in `size` prop to `Dialog` (`"default"` | `"wide"`, default `"default"`). `"wide"` adds the `pl-dialog--wide` class, a near-full-screen width — `calc(100dvw - 2 * var(--pl-space-4))` (with a `100vw` fallback) mirroring `.pl-dialog--fill` on the inline axis, so `size="wide" height="fill"` leaves an even `--pl-space-4` margin on all four sides. `"default"`/omitted adds no class, so existing markup is byte-for-byte unchanged, and an explicit `width` prop still wins as the inline width. No new tokens; `a11y` unchanged.
- 564934a: Add an opt-in `fullScreen` prop to `Drawer` (boolean, default `false`). When set it adds the `pl-drawer--full` class and ignores `size`/`width` (no inline extent), turning a top/bottom sheet into a full-screen sheet — `100dvh` tall (with a `100vh` fallback), `max-height: none` to override the 85dvh cap, edge-to-edge (no border/radius), and padded by `env(safe-area-inset-*)` on all four sides so the head/foot clear a notch or home indicator while the body still scrolls. Omitted/`false` leaves markup byte-for-byte unchanged. No new tokens; a11y is unchanged (role=dialog, aria-modal, focus trap, Esc close) — because a full-screen sheet has no backdrop to tap, give it a `title` so it renders a close button.

### Patch Changes

- Updated dependencies [c306683]
- Updated dependencies [564934a]
  - @protolabsai/ui-css@0.72.0

## 0.71.0

### Minor Changes

- 9b12a45: Add `ImageDropzone` to `@protolabsai/ui/forms` — an image/file picker with three equivalent input paths: click / Enter / Space open a hidden file browser (the always-available non-drag path, WCAG 2.5.7), drag-and-drop, and paste (while focused, via the clipboard files). The chosen file is read to a data URL and handed to `onFile(file, dataUrl)`; a file whose type doesn't match `accept` (default `image/*`) is rejected inline — a DS `Callout` error tone inside a `role="alert"` region — and never reaches `onFile`. The drop target is a focusable `role="button"` named from `label`, with a visible focus ring and an optional `hint`. Passing `value` (a data URL or `src`) switches to a filled preview plus a labelled Clear button (`onClear`); `compact` renders a square thumb-sized slot and reuses `ImageThumb` md for the filled preview. It never renders a free-text media-reference field — picking from history is the consumer's job. Styled with `.pl-dropzone*` over `--pl-*` tokens (inset surface, dashed `border-strong`, accent drag-over border, focus-token ring).
- 1a24e0e: Add `ImageThumb` and `ThumbnailStrip` to `@protolabsai/ui/data`. `ImageThumb` is a square image tile — standalone it renders as a `<button aria-pressed>`, inside a `ThumbnailStrip` it renders as a `role="option"` with `aria-selected` and roving tabindex. It supports `loading` (DS `Spinner` + `aria-busy`), `pruned` (image-less placeholder), `badge`, `starred`, `onSelect`, and `size` (`"sm"` | `"md"`); state conveyed by visual markers is folded into the accessible name (base name is `alt`). `ThumbnailStrip` is a `role="listbox"` with `aria-label`/`aria-orientation` and roving tabindex (exactly one item tabbable): ArrowLeft/Right (and Up/Down) + Home/End move focus, Enter/Space select and call `onValueChange`; `connectors` draws a decorative `→` between items and `branches` renders a count chip. Overflow scrolls horizontally, reusing the DS `ScrollArea` (`.pl-scroll`). Styled with `.pl-thumb*` / `.pl-thumbstrip*` over `--pl-*` tokens (accent selected ring, focus-token focus-visible ring, sizes off the space scale).
- cdd9756: Add event-bus + host-state helpers to the no-build plugin-kit (`@protolabsai/ui/plugin-kit.js`), so plugin views stop hand-rolling the bridge over raw `postMessage`. `subscribe(patterns, handler, { since, background })` sends `protoagent:subscribe`, tracks the highest `seq` per view in `sessionStorage` and resubscribes with `since` after a remount (no replay of events already seen), routes matching `protoagent:event` frames (`*` wildcard) to `handler({ name, data, seq })`, and returns an unsubscribe. `publish(name, data, { coalesceMs })` sends `protoagent:publish`, qualifies the topic with the plugin id only when the prefix is missing (mirrors the host registry), coalesces to a single trailing send per topic within `coalesceMs`, and stamps each frame with a `source` so the view never gets its own publishes back. `onEvent(handler)` is a raw tap on every forwarded frame. `getState()` / `setState(obj)` persist host-kept, per-view state over `protoagent:state:get` / `protoagent:state:set`; on a host that doesn't implement them they resolve to `undefined` without throwing. The five existing exports (`initPluginView`, `whenReady`, `getToken`, `apiUrl`, `apiFetch`) are unchanged. Part of protoLabsAI/protoAgent#4805.
- 2b968c4: Add a `Slider` (single-thumb range) primitive to `@protolabsai/ui/forms`, built on Radix Slider. Controlled via `value` / `onValueChange` (DS convention), with `min`/`max`/`step`, an optional visible `label` (or `ariaLabel` when there's no visible label), `showValue` readout, `formatValue` (used for the readout and the thumb's `aria-valuetext`), `size` (`"md"` | `"sm"`), plus `disabled`/`className`/`id`/`name`. The thumb is a real `role="slider"` with full keyboard support and a ≥24×24 WCAG 2.5.8 hit target; styled with `.pl-slider*` classes over `--pl-*` tokens.

### Patch Changes

- 67ba0e0: Ship the MIT `LICENSE` file in the repo root and in each published package tarball (`@protolabsai/ui`, `@protolabsai/ui-css`, `@protolabsai/design`). The manifests already declared `"license": "MIT"` but shipped no license text, so downstream bundles could not satisfy MIT's notice requirement. No code, token, or CSS changes.
- Updated dependencies [9b12a45]
- Updated dependencies [1a24e0e]
- Updated dependencies [67ba0e0]
- Updated dependencies [2b968c4]
  - @protolabsai/ui-css@0.71.0
  - @protolabsai/design@0.14.1

## 0.70.0

### Minor Changes

- 5dd43b3: Markdown: blockquotes in `<Markdown>` now get a hover/focus copy button (the same `CodeBlockCopyButton` and copied confirmation as code blocks) that copies the quote's plain text. It renders on the outermost quote only and is on by default; opt out with `controls={{ blockquote: false }}` (or `controls={{ blockquote: { copy: false } }}`).

### Patch Changes

- Updated dependencies [5dd43b3]
  - @protolabsai/ui-css@0.70.0

## 0.69.1

### Patch Changes

- 8d3d5a8: menu: a `MenuItem` trailing `action` no longer also selects its row. Its click stopped `pointerdown` from reaching the item but not `pointerup`, which Radix answered with a synthetic click on the item; in the protoAgent fleet switcher, starring an agent navigated to it.
  - @protolabsai/ui-css@0.69.1

## 0.69.0

### Minor Changes

- 66666b6: menu: add `MenuGroup` and `MenuFilter` to `@protolabsai/ui/menu`

  Two new pieces for building a filterable, sectioned `Menu` (the fleet switcher's design-system gaps):
  - **`MenuGroup`** — a collapsible section header. A focusable row (`role="menuitem"`, `aria-expanded`) with a rotating chevron, an optional `count` Badge, and the section's rows as children. Toggling it never closes the menu; Enter/Space/click toggle, Left Arrow collapses and Right Arrow expands. Collapsed children are not rendered, so Radix's arrow-key roving focus skips over them. Controlled via `collapsed`/`onCollapsedChange`, or uncontrolled from `defaultCollapsed`.
  - **`MenuFilter`** — a text box pinned at the top of a `Menu`. While it has focus, typed characters stay in the box instead of triggering the menu's typeahead; Down Arrow moves focus into the first row and Up Arrow from that row returns to the box; Enter calls `onSubmit`; Escape clears the text first and closes the menu only once the box is already empty. Controlled via `value`/`onValueChange`, with a clear button (the DS `Input`).

  Additive: the existing `Menu` API, markup and keyboard contract are unchanged (with no `MenuFilter` present, Escape dismisses as before).

### Patch Changes

- @protolabsai/ui-css@0.69.0

## 0.68.6

### Patch Changes

- 7e964e8: AppShell's right column stays inside the window. A saved `rightWidth` wider than the available span now renders at what fits, leaving the left column its `minLeftWidth`, and comes back when the window widens. The stored width isn't rewritten by a resize, so nothing changes for hosts that persist it. Below `minRightWidth` the panel keeps narrowing instead of collapsing, and it stays mounted.

  Also fixes an endless re-render in AppShell when a host omits `bottomItems`: the `[]` default was a new array on every render.
  - @protolabsai/ui-css@0.68.6

## 0.68.5

### Patch Changes

- 7f4b673: DropdownSelect and Menu: a single touch (or pen) tap on the trigger now opens the menu and keeps it open. Radix's trigger toggled open on `pointerdown` for every pointer type, so on touch the rest of that same tap (pointerup, the synthetic click, and the non-modal dismissable layer's outside-pointer handling) immediately closed it — you had to press, slide onto an option and release. A small internal helper defers the open to the trailing `click` for touch/pen and leaves mouse and keyboard behaviour unchanged. No public API, markup, class, token or CSS changes.
  - @protolabsai/ui-css@0.68.5

## 0.68.4

### Patch Changes

- c981987: Banner: add a `role?: "status" | "alert"` prop (default `"status"`) applied on the root independently of `tone`. This preserves the polite live-region default for every banner — including a red `tone="error"` one — and exposes a deliberate assertive opt-in, so visual tone no longer implicitly chooses live-region urgency (WCAG 4.1.3). Classes, styles, DOM structure, and all existing defaults are unchanged; the prop is purely additive.
- 42aadd7: Document the protoLabs bookends v1 video recipe beside the existing Splash stories (#606 slice 3). A new `docs/reference/brand-video.md` DS reference captures the approved intro/outro routing (splash —300ms bumper fade→ title —600ms Edge Sweep→ content; content, final caption held fully readable ≥4s / ceil(4·p/q) frames before the edit, —600ms Edge Sweep→ bumper —300ms bumper fade→ Star-on-GitHub end card), with the Edge Sweep as the sole signature transition and the fade restricted to exactly the `splash→title` and `bumper→endcard` boundaries. It documents the 600/300ms durations and the `--pl-motion-ease-video` easing, the edge-sweep geometry and the opaque-shot/no-dark-dip fade, frame quantization/CFR and endpoint ownership, reduced-motion hard cuts (both transitions, ceil(N/2), interval retained), controlled/static/offline capture rules (approved marks + Geist, clear space, safe bands, white-label tokens, no `navigator.webdriver` hack), and links the real generated foundation exports (`@protolabsai/design/video`, `/video.json`, `/video/frames.svg`), clearly separating the protocol/schema ids from the package version. Protocol/schema versions and the AA/pixel-diff status are cited verbatim from the generated manifest — nothing invented.

  The `@protolabsai/ui` Storybook adds a `Components/Splash` → `Bookends` recipe gallery rendering the same routing/tokens on the real, unchanged `Splash`/`BootGate` APIs — controlled, static, non-autoplay, no new runtime component and no change to `splash.tsx` (the 450ms default and all existing Splash stories are untouched). A new `brand-video.test.mjs` binds the story and the doc to the generated contract so neither can drift, and discoverability links were added to `docs/reference/visual-identity.md` and `docs/reference/README.md`. Documentation only — no component behavior changes.

- ef41b9e: Add the video-bookend motion-token foundation (protoLabs bookends v1, #606 slice 1). Three additive canonical tokens ship: `--pl-motion-duration-shot` (600ms), `--pl-motion-duration-bumper-fade` (300ms), and `--pl-motion-ease-video` — a CSS `linear()` easing serialized from 65 uniform samples of the exact easeInOutCubic. A new pure, acyclic `src/video-motion.js` is the single source for the easing: `videoEase(u)` is the exact finite-clamped runtime curve, and the emitted `linear()` is a faithful approximation of it (≥ 8-dp stops, exact 0/1 endpoints, ≤ 4e-4 error), never a cubic-bezier lookalike. Existing UI motion and all other tokens are unchanged; the new durations/easing are theme-invariant and have no renderer consumer yet (that lands in a later slice). The published `@protolabsai/ui` plugin-kit.css (the no-build DS bundle, which inlines the design tokens) is regenerated so its `--pl-*` set stays in sync — a patch-level additive change, no component behavior touched.
- 3fd8698: ConfirmChip: the proposal preview scrolls in whole lines, with scroll shadows. Its box was a fixed height that cut the last visible row in half, and with overlay scrollbars (macOS) that read as clipped text rather than "scroll for more". It now holds exactly six lines, and a soft shade appears at the top or bottom edge only while there's more to scroll that way. A short proposal shows no shade.
- Updated dependencies [3f9ea1f]
- Updated dependencies [ef41b9e]
- Updated dependencies [3fd8698]
  - @protolabsai/design@0.14.0
  - @protolabsai/ui-css@0.68.4

## 0.68.3

### Patch Changes

- 7fcccfd: `Tabs` and `SideNav` (#609 ds-o0k): their responsive collapsed branches now open the same quiet ghost trigger + themed radio DS `Menu` the responsive `TabBar` uses (ds-z33), in place of the native `<select>`. Each collapsed row is a `menuitemradio` with the item's icon + badge + an active check; selecting a row switches the active section (Radix owns roving focus, typeahead, Enter/Space/Esc/Home/End and focus restoration to the trigger). A disabled OR locked row is refused exactly as the old `<select>` was, and a locked row shows a collapsed SVG lock (never the expanded strip/rail's 🔒 emoji). Long labels flex/ellipsize on the trigger without losing the full accessible name: the trigger is named with `aria-labelledby` composed from the label span React actually renders plus a visually-hidden context span, so the browser-computed name always contains the on-screen label (WCAG 2.5.3 Label in Name, 4.1.2) even for an opaque component or `Fragment` label — the label components are never executed to read text from them. Typeahead `textValue` is derived from extracted primary label text (descending through `Fragment`s and intrinsic elements) and falls back to the item's stable `id` only for opaque content; that `id` fallback is typeahead-only and never appears in the trigger's accessible name. `SideNav`'s required `ariaLabel` names the menu/group/trigger, its group headings are preserved as section headings inside the menu and its pinned `header` stays above the switcher; `Tabs`' optional label/"Select tab" fallback and `variant`/`attached` are preserved. The 30rem (`Tabs`) / 15rem (`SideNav`) container-query thresholds, responsive opt-in and expanded markup are unchanged; non-responsive SSR output is byte-identical for all three navigation consumers. Additive — no public props, exports or dependencies change. New grouped switcher styling (`.pl-tabs__switcher`/`.pl-sidenav__switcher`, the `.pl-*__collapsed` toggles and the visually-hidden `.pl-nav-switcher__context` name helper) lands in `@protolabsai/ui-css` (tokens only) with the regenerated `plugin-kit.css`; a new `ResponsiveNavigation.stories.tsx` collects the collapsed demos for both components across both themes and thresholds (the existing `Tabs`/`SideNav` story files are unchanged).
  - @protolabsai/ui-css@0.68.3

## 0.68.2

### Patch Changes

- ea3b09f: `EditableText` is now IME- (composition-) safe and finalizes exactly once. Enter and Escape are ignored while an IME composition is open — honoring both the tracked compositionstart/compositionend lifecycle and `nativeEvent.isComposing` — so confirming/cancelling a candidate no longer commits or cancels the edit. A session now finalizes once: the keyboard path followed by a trailing blur no longer double-fires `onCommit`/`onEditingChange`, and a blur that lands mid-composition is deferred to compositionend. Finalization reads the input's settled DOM value rather than the render-captured draft, so the final composed text is committed even when the browser fires the final IME `input` event after compositionend (it no longer saves a pre-final draft or discards a real rename as unchanged). All existing public props and behavior are unchanged — trimmed empty/unchanged values still skip `onCommit` while ending the session, `validate` refusal keeps the session live, and `commitOnBlur`, `onCancel`, and `onEditingChange` contracts hold. Prerequisite for protoContent#609 responsive navigation switchers (collapsed TabBar rename); no public API changes.
- 586b8af: Menu (#609 C): main portal content now stays inside the originating theme scope. The public `Menu` and the private `navigation-menu.internal` composition share a scoped-theme portal boundary so a menu opened from a locally-scoped theme — a light island in a dark page, a white-label consumer's `--pl-*` overrides — inherits that scope's tokens (color, spacing, font, radius, and custom properties) via the native cascade instead of painting from the root theme / `document.body`. Public API, content markup/classes, positioning, height and keyboard are unchanged; nested submenu portals are unaffected (deferred to a later slice).
- e9f63a7: Add a private, opt-in close-autofocus editor handoff to the pre-public navigation-menu composition (`navigation-menu.internal.tsx`) as foundation B for protoContent#609. A new `useEditorHandoff` controller + a `RenameMenuItem` (which reuses the public `MenuItem` verbatim) let an explicit rename — editing a session label — close the menu once and hand focus to an editor mounted outside the menu: while a one-shot handoff is armed, the menu's `onCloseAutoFocus` calls `preventDefault()` to suppress Radix's return-to-trigger autofocus, and focus moves to the editor's registered node exactly once, the moment both the handoff is armed and the node is present (whichever happens second). It is deterministic — no requestAnimationFrame guess, no close/reopen cycle, and never a `focus()` on an absent node — and a fresh open discards any unconsumed handoff so a stale arm can never suppress the default on a later, unrelated close. When no handoff is armed the close is left entirely to Radix's default (focus returns to the trigger, WCAG 2.4.3), so the public Menu and the radio composition are behaviorally unchanged. This module is still not exported from any barrel or `package.json` entry; no new public props, exports, or dependencies are added. Scoped portals remain deferred to a later #609 card.
- dd37286: Add a private, pre-public navigation-menu composition (`navigation-menu.internal.tsx`) as foundation A for protoContent#609. It is a minimal, independently usable Radix DropdownMenu root/content that reuses the public Menu's exact positioning contract (`pl-menu`, `modal={false}`, `sideOffset={4}`, `collisionPadding={8}`, `loop`, the Radix available-height cap) and adds a controlled single-select radio group: `RadioGroup` (controlled `value`/`onValueChange`, named `role="group"`) and `RadioItem` (`role="menuitemradio"` + `aria-checked`, rich primary-label slot, decorative icon/badge/check slots that are `aria-hidden` and an explicit label-only `textValue` so none of them pollute the accessible name or typeahead). Radix owns all keyboard navigation, roving focus, typeahead and selection — no custom key loop or new dependency. Ordinary management rows reuse the existing `MenuItem`/`MenuSub` outside the selection group. Focused `menu.css` deltas add a fixed-width accent check slot and a muted badge over existing `--pl-*` tokens, and `dist/plugin-kit.css` is regenerated. This module is not exported from any barrel or `package.json` entry; the public Menu's output, keyboard behavior and API are unchanged. Scoped portals and explicit focus handoff are deferred to later #609 cards.
- 2522ee7: Menu (#609 D): a nested submenu now resolves the theme scope applicable at its OWN trigger, including a nearer scope wrapped around that trigger inside the main content — without leaving the out-of-scroll portal placement. `Menu`/`NavigationMenu` resolve ONE in-scope mount node (`useScopedThemePortal`, `scoped-theme-portal.internal`) and publish it to descendant submenus via the private `ScopedThemeContainerProvider`; every `MenuSub` portals its Radix `SubContent` into THAT shared node rather than mounting one inside the scrolling main `.pl-menu` content. That node lives in the originating scope but OUTSIDE the scroll container (`overflow-y: auto`, which per CSS also forces horizontal overflow to `auto`), so a side-opening submenu is a SIBLING of the main content and is never clipped by its overflow — while still inheriting the originating `--pl-*` scope rather than `document.body` / the root theme.

  Because that shared node commits at the MENU-ROOT scope, it would otherwise miss any nearer scope a consumer wraps around a submenu's own trigger INSIDE the content (a management region that re-skins its own `--pl-*` tokens — a light island in a dark page, a white-label consumer's local overrides). `MenuSub` now closes that gap: on open it reads — live — every `--pl-*` override that applies at the actual subtrigger but would be dropped by the portal, and forwards them onto the `SubContent`. Override NAMES are discovered from BOTH the trigger's live computed cascade (so a nearer scope declared through a STYLESHEET — a class, `[data-theme]`, any selector — is surfaced, not only an inline one) AND inline declarations between the trigger and the shared node (the fallback where an engine exposes no computed custom properties); a name is forwarded only where its resolved value at the trigger DIFFERS from its value at the shared node, so a genuine nearer override lands while a token merely inherited from the menu-root scope is never echoed back. The submenu therefore resolves the subtrigger's APPLICABLE scope across the second portal boundary — the shared scope by inheritance plus any nearer override by this forward — for color, spacing, radius, font and any custom consumer property. It forwards by `--pl-` prefix (never a data-theme copy, never a finite color whitelist) and re-reads on every open, so a reopened submenu reflects a changed override rather than a stale value; when there is no nearer override nothing is forwarded and the content is byte-for-byte unchanged.

  The private `navigation-menu.internal` composition picks this up for free by reusing the public `MenuSub` verbatim for ordinary management rows outside the radio group. Radix still owns submenu positioning, collision, height and keyboard ownership; the forward only adds inherited `--pl-*` custom properties to the content (never a positioning style or a class), so `Menu`/`MenuSub` public API, markup, class list and default close-autofocus are unchanged, and a bare `MenuSub` with no enclosing provider keeps Radix's ORIGINAL `document.body` portal (it resolves no own mount node — one beside the subtrigger would sit inside the raw parent's scrolling content and clip a side-opening submenu; usable with no scope present, with nothing to forward). No new public props, exports, package export entry, or dependency.

- 200f193: `TabBar` (responsive): the collapsed branch now opens a themed design-system `Menu` instead of the OS `<select>`. A quiet ghost trigger shows the active session (icon · ellipsized label · fixed down chevron) and opens a menu of radio rows (icon / label / badge / active check) that switch the active tab, plus a per-session management section — outside the radio selection group — that renames or closes a session without ever selecting it (each affordance appears only where its `onRename` / `onClose` callback exists). The existing add "+" stays beside the trigger, and `addDisabled` / `addDisabledLabel` / `addLabel` are unchanged.

  Renaming routes through one shared `EditableText` editor mounted outside the menu and keyed to the editing session — a single mounted/autofocused editor, never one per hidden expanded/collapsed branch. An explicit close-autofocus handoff suppresses the menu's return-to-trigger focus for that one close and hands focus to the editor on mount (deterministic, no `requestAnimationFrame` guess); the editor sits outside both branches so it survives the responsive resize swap and is torn down safely if its session is removed mid-edit.

  Additive and opt-in via `responsive`: no public props change, the non-responsive markup/classes/attributes/order are byte-for-byte unchanged (server output is deterministic and carries no switcher/menu), the responsive expanded strip is unchanged, and the 26rem container threshold is preserved. First navigation consumer of the private Radix `Menu` composition and the IME-safe `EditableText`. Refs #609.

- 775cce8: Menu (#619): focus on menu rows is now visible. The shared `.pl-menu__item` (ordinary `MenuItem`, `menuitemradio` rows, and `MenuSub` triggers) cleared the UA outline and only swapped the background on `[data-highlighted]`, so a focused row read as ~1.1:1 against the row — effectively invisible and short of WCAG 1.4.11. A `:focus-visible` ring in the DS `--pl-color-focus` token now paints when the UA matches `:focus-visible` (measured 5.96:1 against the dark highlighted row, 3.70:1 in light); it is inset (negative `outline-offset`) so it follows the row's radius and survives the menu's overflow clip at the scrolled top/bottom edge. Radix moves real DOM focus onto the active row during arrow/typeahead, so the ring paints during keyboard traversal; `:focus-visible` is browser-driven and may also match after a pointer interaction that programmatically focuses a row — that behavior is accepted (protoContent#620), with no JS modality tracking added to suppress it. The existing `[data-highlighted]` hover fill is retained unchanged; disabled/destructive behavior, Radix keyboard ownership, all public props/exports and emitted HTML are unchanged. The generated `plugin-kit.css` is regenerated to match.
- Updated dependencies [dd37286]
- Updated dependencies [200f193]
- Updated dependencies [775cce8]
  - @protolabsai/ui-css@0.68.2

## 0.68.1

### Patch Changes

- a534312: Fill the Conversation jump-to-latest control with the accent color. `.pl-convo__jump` now takes a solid `--pl-color-accent` fill and `--pl-color-fg-on-accent` glyph (accent-hover on hover), swaps its literal box-shadow for `--pl-shadow-popover`, drops the muted grey border for a transparent one that holds the 32px box geometry, and carries an explicit `:focus-visible` ring matching the DS button (`--pl-border-width` solid `--pl-color-fg`, offset `--pl-space-0_5`). Geometry, position, circular shape, the `pl-convo__jump` class, the "Jump to latest" aria-label and scroll behavior are unchanged. Arrow-on-fill contrast clears WCAG 1.4.11 non-text 3:1 in dark and light at rest and hover. The bundled `@protolabsai/ui/dist/plugin-kit.css` is regenerated to match.
- Updated dependencies [a534312]
  - @protolabsai/ui-css@0.68.1

## 0.68.0

### Minor Changes

- fb89382: Add command palette filter and rank callbacks, display-only shortcut keycaps, public matchCommand, and source icons. Preserve selection by command identity through reranking and keep remote results unfiltered unless explicitly opted in.
- 178677b: Add a RadioCard action slot as a sibling of the selectable label inside the card border. Actions keep independent focus and activation, while cards without an action retain their existing markup.

### Patch Changes

- f940b07: Drop stale command-palette provider results immediately when the query changes and reset keyboard selection. Static matches remain runnable while providers are loading.
- ed4c907: Add the static 28px display font-size token and text-ui-display Tailwind utility for single-value readouts. Document its restricted usage and show a monospace pairing-code example in Foundations.
- 90dc121: Keep Vega-Lite story charts inside their cards and shorten three Bar labels so only one demonstrates truncation.
- 1a5fb28: Dismiss only the top-most modal overlay on Escape, leaving dialogs open when an interactive popover or menu consumes the key. Preserve body scroll lock until the last overlay closes, including out-of-order removal.

  Honor child Escape handlers that prevent default or stop propagation. An open tooltip now takes one Escape before its dialog, preserving tooltip dismissal without moving focus.

  Escape inside a modal palette nested in a Dialog or Drawer now pops only its top view or closes only the palette. Modal palettes share the overlay scroll lock; inline palettes claim focused Escape without locking the page.

- Updated dependencies [243fdcc]
- Updated dependencies [fb89382]
- Updated dependencies [178677b]
- Updated dependencies [ed4c907]
  - @protolabsai/design@0.13.0
  - @protolabsai/ui-css@0.68.0

## 0.67.0

### Minor Changes

- e5a987c: Add `ConfirmChip` and `ConfirmChipRejected` to `@protolabsai/ui/ai` — an inline, non-modal confirm (Send / Dismiss / optional "Always allow") that attaches to proposed content (ADR 0118 S19: "the frame proposes; the user decides").

  The component owns the security invariants so no consumer can get them wrong: `role="alertdialog"` + `aria-modal="false"` with no portal, no focus trap, no autoFocus and no `.focus()` call (it never steals focus from a composer); a per-proposal trust reset keyed on `proposalKey`; and a one-shot latch that drops every confirm/dismiss/Escape after the first until `proposalKey` changes. Styled by new token-only `.pl-confirm-chip*` rules in `@protolabsai/ui-css/styles/ai.css`, with a `warning` tone.

- 7f95d12: Add `InlineFrameCard` (+ `InlineFrameCardState`) to `@protolabsai/ui/ai` — a live embedded frame hosted inline in a transcript, the shared surface behind protoAgent's ArtifactRefChip and FrameComponentHost (ADR 0118 D2/D5). It folds the former streaming/BuildingCard placeholder in as a `state` (#574) so the build hands over to the live frame in the same box.

  Its central invariant is **no layout jump**: `live`, `loading`, `building` and `resume` share one root `<section>` and one body box held at the same height, so switching states never resizes the outer box. `loading` overlays the mounted frame with a Skeleton; `building` shows a Skeleton plus a status line in an `aria-live="polite"` region (and a determinate Progress when `progress` is set); `resume` makes the whole body one keyboard-reachable button. `superseded` and `unavailable` are compact inline chips instead of the card. It reuses the DS `Skeleton`, `Progress` and `Button` rather than inventing chrome, and is styled by new token-only `.pl-frame-card*` / `.pl-frame-chip*` rules in `@protolabsai/ui-css/styles/ai.css`.

- e959b5b: Message: add an `origin` slot — a "from ‹source›" provenance line for a message sent on the user's behalf (ADR 0118 D4, #575). It renders as its own block line above the message content (never inline, so the label can't run into the text). Pass `origin={{ label, icon?, onClick? }}`: with `onClick` it renders a `<button>` (e.g. jump to the frame that proposed the message), otherwise a non-interactive `<div>`; the icon is decorative. Works for every role; the user role is the main use.
- a9589d0: Add optional `caption`, `source` and `sourceLabel` props to `Table` in `@protolabsai/ui/data` (ADR 0118 S1). When either `caption` or `source` is set, the Table renders a single native `<caption class="pl-table__caption">` as its first child — the table's accessible name, with the provenance pinned under the data via `caption-side: bottom`. The caption text lands in `.pl-table__caption-title` and the source in `.pl-table__source` behind a visible "Source:" prefix (override with `sourceLabel`). There is no wrapper element, so when both props are absent the markup is byte-identical to before.

  Provenance now belongs to the DS Table rather than consumer CSS, so every table renders attribution the same way. Styled by new token-only `.pl-table__caption*` rules in `@protolabsai/ui-css/styles/data.css` (`--pl-font-size-xs` + `--pl-color-fg-muted` for the source, `--pl-color-fg` for the title), with a long source wrapping via `overflow-wrap: anywhere`.

### Patch Changes

- Updated dependencies [e5a987c]
- Updated dependencies [3f5ff78]
- Updated dependencies [d1e59dd]
- Updated dependencies [aabf6d3]
- Updated dependencies [7f95d12]
- Updated dependencies [e959b5b]
- Updated dependencies [a9589d0]
- Updated dependencies [2af1a9d]
  - @protolabsai/ui-css@0.67.0
  - @protolabsai/design@0.12.0

## 0.66.1

### Patch Changes

- 4b951fe: ui/Foundations story + design docs: document the radius scale (`--pl-radius`, `--pl-radius-md`/`-lg`/`-xl`/`-pill`) and spacing half-steps (`--pl-space-0_5`/`-1_5`/`-2_5`) in `docs/reference/visual-identity.md` and `docs/reference/foundation.md`, and render the full 11-step spacing ladder plus a radius swatch per token in the Foundations/Geometry Storybook story (xl marked large-overlays-only). Docs + Storybook story only — no component API, styles, or token output change; the `@protolabsai/ui` bump reflects the changed committed story file, matching the precedent set by the Button raw-`<button>` docs changeset.
  - @protolabsai/ui-css@0.66.1

## 0.66.0

### Minor Changes

- 5835ac6: Add three spacing half-steps beside the unchanged integer ladder (1..12): `--pl-space-0_5` (2px, hairline/nudge — icon-to-text offsets, tight chip padding), `--pl-space-1_5` (6px, dense gaps), and `--pl-space-2_5` (10px, the rung between 8 and 12). The `_` in the var name is intentional — a custom-property name can't contain a dot. The Tailwind preset exposes these under the conventional dotted keys `0.5`/`1.5`/`2.5` (so `p-0.5`, `gap-1.5`, `mt-2.5` resolve), and every existing spacing key is preserved. Spacing is theme-invariant — none of these vars appear in the light / `[data-theme]` blocks.

  Deliberately NOT added: 3px, 5px, 7px, 9px, 14px. Snap to a neighbour instead — 3→2|4, 5→4|6, 7→6|8, 9→8|10, 14→12|16.

  `@protolabsai/ui` bumps because its committed no-build bundle `packages/ui/dist/plugin-kit.css` is regenerated to track the tokens, so consumers of that bundle gain the same three `--pl-space-*` vars (`@protolabsai/ui-css` moves with it via the `fixed` version group).

### Patch Changes

- dd53054: ui/Button: document the raw-`<button>` rule as Storybook docs on the Button story meta (`parameters.docs.description.component`). Per [protoContent#551](https://github.com/protoLabsAI/protoContent/issues/551): action buttons — a label or icon that does one thing — use the DS `Button`; a raw `<button>` is sanctioned only for composite row/trigger elements (a whole-row drawer item with icon + label + trailing meta, an agent-switcher trigger, a history-row toggle), which must carry `type="button"`, use the DS focus-visible ring and the DS color/spacing/type tokens with no literals, and have multi-element children. Docs-only: Button's API, styles and existing stories are unchanged.
- c6ec20e: Move the AI/chat + ThemePanel literals onto the #525 radius scale and #547 spacing half-steps (value-preserving swaps; the only snaps are the sanctioned #525 radius snaps). In `ai.css` the system-message and suggestion pills go from `100px` to `var(--pl-radius-pill)`, the message-bubble corners and `.pl-prompt` move to `var(--pl-radius-lg)` (the bubble keeps its asymmetric shape: three corners `--pl-radius-lg`, one `--pl-radius`), the chip-thumb's `3px` snaps to `var(--pl-radius)`, and every exact `2/6/10px` gap/padding/margin becomes `var(--pl-space-0_5 | 1_5 | 2_5)` (with `4/8/12px` neighbours in the same declarations moving to `--pl-space-1 | 2 | 3`). In `theming.css` the two `2px` tile radii snap to `var(--pl-radius)` and the `2px`/`6px`/`3px 6px` paddings move to the half-steps. `theming.tsx`'s inline `gap: 6` becomes `"var(--pl-space-1_5)"`. Border widths, sizes, outlines, `0`, `50%` circles, `1px` hairlines and ruled-out one-offs (`14px`, `5px`, `3px`, `28px`) are untouched. `packages/ui/dist/plugin-kit.css` is regenerated so its bundled partials track the tokens (`@protolabsai/ui` moves with it via the `fixed` version group).
- Updated dependencies [20a3082]
- Updated dependencies [2876bdd]
- Updated dependencies [c6ec20e]
- Updated dependencies [e5311b0]
- Updated dependencies [33992a7]
- Updated dependencies [e840ba5]
- Updated dependencies [5835ac6]
  - @protolabsai/ui-css@0.66.0
  - @protolabsai/design@0.11.0

## 0.65.0

### Minor Changes

- f607d69: ui/CommandPalette: add `align` (`"top"` default | `"center"`) and `scrim` (default `true`) presentation options, plus `--pl-cmdk-list-max-height` / `--pl-cmdk-list-min-height` CSS hooks on the results list.

  `align="center"` vertically centers the panel and `scrim={false}` makes the overlay transparent — the frameless desktop-launcher shape — via first-class `.pl-cmdk-overlay--center` / `.pl-cmdk-overlay--no-scrim` classes ordered after the base overlay, so hosts no longer need `!important` to re-declare `.pl-cmdk-overlay` / `.pl-cmdk__panel`. The results list now caps and floors its height from the two CSS variables (unset → the DS defaults: `max-height: 340px`, no floor), so a host can keep the panel from jumping as the match count changes without forking `.pl-cmdk-commands__list`. Defaults are byte-for-byte identical to today; the new rules ship in `plugin-kit.css`, and a Storybook "Launcher" story demonstrates the presentation.

- a3c1ada: ui: add a `height` prop to `Dialog` — `"content"` (default, unchanged: sized to its content, capped by the shared max-height), `"tall"` (a fixed tall dialog, `min(90dvh, 1000px)`), and `"fill"` (grows the dialog to the viewport cap). For `"tall"`/`"fill"` the body becomes a flex column with `min-height: 0` that fills the leftover space and scrolls internally, so the head and footer stay pinned. Uses `dvh` with a `vh` fallback. Retires the `.pl-dialog` / `.pl-dialog__body` height + flex-body override hotspot in protoAgent (docviewer, MCP catalog browse, settings). The Dialog DOM is otherwise unchanged and the default is byte-for-byte identical to today. Tokens only; the new `.pl-dialog--tall` / `.pl-dialog--fill` / `.pl-dialog__body--fill` rules ship in `plugin-kit.css`.
- 6ce20c5: ui: AppShell/MobileNav — add an optional `moreTab?: boolean` prop (default `true`) that controls the built-in "All surfaces" (More) tab and its overflow `Drawer`. Passing `moreTab={false}` skips rendering both, for hosts that fold "more" into their own chrome (e.g. protoAgent's header drawer, which otherwise hides the DS tab with a CSS override). `AppShell` forwards the prop to its `MobileNav`. Default behaviour is unchanged — omitting the prop renders exactly as before.

### Patch Changes

- 218cc1b: ui: add a `--pl-toast-offset-top` custom-property hook to the toast stack. Top-anchored stacks (`top-right`/`top-left`/`top-center`) now add this variable (default `0`) and the top safe-area inset to the DS top inset, so a host with a fixed header (e.g. protoAgent's 52px mobile app bar) can push toasts clear of it by setting the variable — no more overriding `.pl-toast-stack[data-position="top-right"]`. Unset, both extra terms are `0px`, so the stack computes to today's `--pl-space-4` inset and rendering is byte-for-byte unchanged; bottom-anchored stacks are untouched. Tokens/CSS only; the new rules ship in `plugin-kit.css`, and a Storybook story demonstrates the offset.
- Updated dependencies [f607d69]
- Updated dependencies [a3c1ada]
- Updated dependencies [218cc1b]
  - @protolabsai/ui-css@0.65.0

## 0.64.0

### Minor Changes

- 6a97995: ui: add `Chip` — an inline reference chip (icon · label · meta, plus an optional note in `block` mode). A Chip points at an object; activating it opens or navigates that object. The rendered element follows behaviour: `onClick` → `<button type="button">`, `href` → `<a>`, neither → an inert `<span>`. Discriminated-union props reject illegal combinations (`onClick`+`href`, `note` without `block`, `tone` without `status`). Interactive chips read as clickable at rest and take Button's focus ring; toned chips keep their border through hover and carry a visible status word. Replaces the hand-rolled `ArtifactRefChip` / `CodeRefChip` / `ScheduledChip` copies in protoAgent. Tokens only; `.pl-chip` ships in `plugin-kit.css`.

### Patch Changes

- Updated dependencies [6a97995]
  - @protolabsai/ui-css@0.64.0

## 0.63.0

### Minor Changes

- 2dff4af: Add Count primitive
- 1be447c: Dialog: add an opt-in `padding` prop (`"default" | "roomy" | "none"`).

  `<Dialog>` gains a `padding` prop controlling the body padding without shifting the app-wide default. `"roomy"` adds `.pl-dialog__body--roomy` (24px / `--pl-space-6`) for airier content dialogs; `"none"` adds `.pl-dialog__body--flush` (0) for edge-to-edge bodies; `"default"` (or omitting the prop) leaves the markup and CSS exactly as before (`--pl-space-4`). New token-only `.pl-dialog__body--roomy` / `.pl-dialog__body--flush` rules land in `overlays.css` and the regenerated `plugin-kit.css`.

- 62183b5: Input: add an optional `onClear` clear affordance on the `.pl-input-affix` contract.

  `Input` gains `onClear?: () => void` and `clearLabel?: string` (default "Clear"). When `onClear` is set, a trailing `type="button"` clear control (`.pl-input-affix__btn`) renders inside the field's right padding with a DS-owned inline X glyph — no icon-package dependency, so it works in plugin iframes. It composes with `icon` (both `.pl-input--with-icon` and `.pl-input--with-trailing` apply), never submits an enclosing form, and follows the input's `disabled` state. Bare and icon-only `Input` output is unchanged.

  The shared trailing-button styling now guarantees a ≥24×24 target (WCAG 2.5.8), dims when disabled, and uses `var(--pl-color-focus)` for its focus-visible ring (previously `var(--pl-color-border-strong)`).

- 4e8ea40: Tabs: add an opt-in `attached` prop that fuses the strip onto the panel below it.

  `<Tabs attached>` adds `.pl-tabs--attached` to its root — the standard tabbed-surface layout (an AppShell tabbed column). The strip becomes a top-radiused `bg-raised` card bordered on every side but the bottom (`padding: var(--pl-space-2) var(--pl-space-3) 0`, `border-radius: var(--pl-radius) var(--pl-radius) 0 0`), and its immediate next sibling (the panel) loses its own top border and top radii via `.pl-tabs--attached + *`, so the two read as one continuous surface. When `responsive`, the class lands on the `.pl-tabs-wrap` root (the element adjacent to the panel) instead of the inner strip. New token-only rules land in `navigation.css` and the regenerated `plugin-kit.css`; omitting the prop leaves the markup and CSS exactly as before.

- 5942949: Add a `@protolabsai/ui/browser` entry point: a single self-contained ESM bundle (`dist/ui.esm.js`) that protoAgent plugin iframe pages can `import` to use the React DS components with no build step. It inlines React, react-dom and a plugin-safe component subset — `createRoot`, `Button`, `Badge`, `Card`, `Tag`, `Input`, `ScrollArea`, `CodeBlock`, `Alert` — plus the React runtime a no-build page needs (`React`, `createElement`, `Fragment`, and the common hooks) so pages build elements and run hooks against the one bundled react, with no external bare imports. CSS is not bundled: consumers keep linking `plugin-kit.css`. Built by `scripts/build-browser-bundle.mjs` (now part of `pnpm build`), minified and byte-deterministic; the artifact is committed like `dist/plugin-kit.css` so the export resolves at publish.

### Patch Changes

- 9d004e4: Migrate the nav/app-shell count badges to the typed `Count` primitive. Tabs, SideNav, TabBar, and AppShell's rail now render their count pill via `<Count>` (AppShell keeps the "9+" cap through `variant="rail"`) instead of hand-written `.pl-count` spans. Rendered markup is unchanged.
- f8be9a8: Input: add clear-affordance (`onClear`) Storybook stories and DOM regression tests.

  Adds five `Input` stories under Components/Forms — bare, icon-only, clearable, icon + clear, and disabled + clear — all rendering the real component. Locks the behavior with `ui/src/__tests__/input-clear.test.mjs` (node --test + happy-dom): the `.pl-input--with-icon` / `.pl-input--with-trailing` modifiers, the `type="button"` clear control and its accessible name (default + `clearLabel` override), a single `onClear` per click with no enclosing-form submit, the disabled clear button following the input, and a regression check that bare and icon-only markup are unchanged. Stories/tests only; no runtime or CSS change.

- 11ba791: Menu: add long-menu + `className` Storybook stories and CSS/class regression tests.

  Adds a "Long menu" story (42 items in a constrained frame) that demonstrates the `.pl-menu` height cap scrolling with arrow-key focus still reaching every item, and a `className` story showing the per-instance merge hook. Locks the behavior with tests: `ui-css/styles/menu.test.mjs` asserts the base `.pl-menu` keeps `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)`, `overflow-y: auto` and `overscroll-behavior: contain` in both `menu.css` and the generated `plugin-kit.css`, and `ui/src/__tests__/menu-class.test.mjs` locks the top-level content class list to `cx("pl-menu", className)` so `pl-menu` is never dropped. Tests-only; no runtime or CSS behavior change.

- 91a8aae: Menu: cap the base `.pl-menu` height and accept a `className`.

  `.pl-menu` now sets `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)` with `overflow-y: auto` and `overscroll-behavior: contain`, so a long menu scrolls inside the collision-aware space Radix measures instead of running off the viewport. DropSelect's existing `.pl-menu.pl-dropselect__menu` rule still wins on width. `<Menu>` gains an optional `className` that merges onto the top-level content alongside `pl-menu` (submenus are unchanged); omitting it leaves the class list and all Radix keyboard/focus/collision behavior exactly as before.

- 5de1c3f: Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/design/package.json')` and `require('@protolabsai/ui/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.
- 94a9514: Storybook: closing stories for protoContent#523. The `Tabs > Attached` story now shows the `attached` fused column next to the unattached default column for comparison, and the Overlays kit gains three dedicated Dialog padding stories (`default` / `roomy` / `none`) that open the real Dialog so the body spacing is directly visible. Stories + tests only — no component or CSS change.
- fc55828: Browser bundle: guard the committed `dist/ui.esm.js` with a render smoke test and a drift check.

  Adds `ui/src/browser.test.mjs` (node --test + happy-dom): it imports the committed `dist/ui.esm.js` artifact, asserts the built file text carries no bare-specifier imports and inlines no `--pl-color-*` token CSS (plugin-kit.css stays the single styling dependency), mounts `Card`, `Badge` and `Button` via the bundle's own inlined `createRoot`/React with the expected text and `.pl-*` classes, and confirms a `Button` `onClick` fires on a real click. Complements the in-memory build contract in `browser-bundle.test.mjs`. A new root `ui-browser:check` script rebuilds the bundle and fails on any `packages/ui/dist` drift; it is chained into `pnpm ci` next to `plugin-kit:check` and wired as its own step in the required `check` job in `.github/workflows/ci.yml` (PROTO.md updated to match), so a stale committed artifact can never merge. Tests and CI only; no runtime or CSS change.

- Updated dependencies [1be447c]
- Updated dependencies [62183b5]
- Updated dependencies [11ba791]
- Updated dependencies [91a8aae]
- Updated dependencies [5de1c3f]
- Updated dependencies [51c56ef]
- Updated dependencies [4e8ea40]
  - @protolabsai/ui-css@0.63.0
  - @protolabsai/design@0.10.1

## 0.62.1

### Patch Changes

- 1dc4af5: Foundations > Typography story: render the `--pl-font-size-*` type scale — one sample line per step (3xs..xl), labeled with the var name + px value, sized with `var(--pl-font-size-<step>)`. Story/docs only; no component behavior changes.
- Updated dependencies [4eca8bb]
- Updated dependencies [9cdbba0]
  - @protolabsai/design@0.10.0
  - @protolabsai/ui-css@0.62.1

## 0.62.0

### Minor Changes

- 8596650: Follow-ups to 0.61.0's theme families (#515): a stricter rulebook, a retune of the Classics that fail it, and panel fixes so a family look survives saving, exporting and importing.

  **Rulebook** (`auditThemeVariant` / `auditThemeFamily`)
  - **Muted text on `bg-subtle` and `bg-inset` must clear 4.5:1.** The design system renders secondary text on both (`.pl-count`, avatars, `⌘K` key chips). The stock themes clear it at 6.6–7.9:1. Several Classics variants didn't: Catppuccin dark was 3.00:1 and Kanagawa light 3.42:1.
  - **Text tiers stay tiers.** `fg` vs `muted` must be ≥ 1.4:1 and `muted` vs `faint` ≥ 1.3:1. The stock themes sit at ~2.2 and ~1.9. Without this, the muted rule above can be met by pushing `muted` up next to `fg`.
  - **The Classics are retuned** to pass both rules. Surfaces move first, preferring a remap to another official palette color over a lightness nudge, and every change is commented at the value.
  - **Borders.** `border` must be ≥ 1.1:1 and `border-strong` ≥ 1.4:1 against `bg` and `bg-raised`, and `border-strong` must read stronger than `border`. The stock themes sit at 1.18–1.25 and 1.60–1.72. One dark's `border-strong` was _weaker_ than its `border` on cards.
  - **Look-alikes.** The accent and each status color, and the statuses among themselves, must be at least 0.06 apart in OKLab. The hue rules couldn't separate near-gray colors or neighbors that differ in hue alone; Everforest dark's accent sat 0.045 from its success color.
  - **Measured as painted.** A translucent surface, fill or status color is composited over the page before contrast, ramp order or distance is measured, and out-of-gamut colors are clipped to sRGB first. `bg` must be opaque. A failure over a translucent fill also implicates `bg`, so a family that repaints `bg` answers for it.

  **ThemePanel**
  - **Saved presets keep their family.** Saving a family look records `family` and `edits` on the preset, so re-applying it and toggling moves within the family. Before, the toggle only swapped the base under it.
  - **Copy JSON → Import round-trips a family look.** The export includes `preset` and `edits`, and `parseImportedPalette` accepts and validates both.
  - **A host preset is never mistaken for a family.** A preset from the `presets` prop, even one whose id matches a family id (the legacy `BUILTIN_PRESETS` ids do), is tracked as `saved`, not as the active family. It moves with the toggle only when it declares `family`, which `BUILTIN_PRESETS` entries now do.
  - **Edits are recorded, never inferred.** The stored blob gains `edits`, the tokens changed on top of the family, so an edit survives a toggle round trip even when it equals the other variant's value. Setting a token back to the family's own value is no longer an edit. A 0.61 blob has no `edits`, so its edits are recovered by elimination: a token counts as an edit only if it matches neither the family's current value nor the value 0.61.0 shipped (a frozen table, `themes/legacy.ts`). A plain diff against the family would misread this release's retuned Classics colors as user edits and carry dark-tuned text into the light variant.
  - **0.61 saved looks migrate.** 0.61 stored a saved preset's own id in `preset`; on load that becomes `saved`, so its tile stays marked.
  - **Copy DTCG** takes each mode from the active family: the light tree is the family's light variant, not the dark overrides laid over the light base.
  - **Switching looks clears every inline `--pl-*` token**, including ones a host painted after the panel mounted.

  The stored blob is additive (`preset`, `edits`, `saved`). Hosts that read only `mode` + `overrides` are unaffected.

### Patch Changes

- @protolabsai/ui-css@0.62.0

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
- Updated dependencies [17a4f4e]
  - @protolabsai/design@0.9.2
  - @protolabsai/ui-css@0.61.0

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

- Updated dependencies [92f6149]
  - @protolabsai/ui-css@0.60.2

## 0.60.1

### Patch Changes

- a0e1af6: `plugin-kit.js`: `apiFetch` now awaits the console's bearer handshake (`protoagent:init`) before sending, bounded to 2 s, when the page is embedded in the console. A view's first request fired from module scope used to race the handshake (the console posts it after the page's scripts run) and go out unauthenticated — "401 Unauthorized" on every token-gated host until a manual refresh. Top-level pages don't wait; a null-token init (open-mode host) releases immediately; a console that never posts can't hang a view. New `whenReady(timeoutMs)` export; `apiFetch` also registers the listener + `ready` ping itself, so a page that skipped `initPluginView` still gets the bearer.
  - @protolabsai/ui-css@0.60.1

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

### Patch Changes

- Updated dependencies [76046fc]
  - @protolabsai/ui-css@0.60.0

## 0.59.2

### Patch Changes

- 5688871: Correct the theming comments that still claimed marketing pins `data-theme="dark"`.

  Marketing was dark-locked once, but that was reversed and shipped — the changelog
  for the 10-starter-themes release already records "Marketing site and VitePress
  docs theme now follow OS `prefers-color-scheme` instead of being locked to dark",
  and `apps/payload/src/app/(frontend)/layout.tsx` has shipped a bare `<html lang="en">`
  since. The generator comments were never updated to match, so
  `@protolabsai/design`'s own emitted `dist/tokens.css` has been telling every reader
  to do the opposite of what the brand actually does — as did the flattened
  `@protolabsai/ui` `plugin-kit.css` that inlines it.

  Both comment sites in `packages/design-system/scripts/build.mjs` (the JSDoc
  theme-emission table and the emitted light-mode banner) now say what is true: OS
  preference drives light mode on every surface, apps and marketing alike, and the
  `[data-theme]` force is for surfaces that ship a theme picker — `applyMode` in
  `@protolabsai/ui` `theming.tsx`. `docs/reference/visual-identity.md` is corrected
  the same way.

  Comments only. `dist/tokens.json` is untouched and `dist/tokens.css` is otherwise
  byte-identical — same 67 vars and 33 light overrides, no token values changed.
  `plugin-kit.css` is regenerated so the bundle stays in sync.

- Updated dependencies [5688871]
  - @protolabsai/design@0.9.1

## 0.59.1

### Patch Changes

- 93756ae: Fix two consumer-reported CSS gaps in `Tabs` and `Table`:
  - **`Tabs variant="segmented"` now scrolls instead of spilling.** The strip was
    an `inline-flex` with no `max-width` and no overflow handling, so a set of
    pills wider than its container escaped it entirely (measured: 14 pills, 1249px
    of content in a 760px container, 506px past the edge and unreachable). The
    `responsive` collapse could not cover this — it is a _container_ query, so it
    fires when the container is narrow, never when the content overflows a wide
    one. The strip is now bounded and scrollable, and pills no longer shrink.
  - **Interactive `Tr` has a `:focus-visible` style (WCAG 2.4.7).** A `Tr` with an
    `onClick` styled `:hover` but not keyboard focus, so consumers making rows
    keyboard-operable (`role="button"` + `tabIndex={0}`) got no focus indicator
    and had to hand-roll one. It now draws the standard `--pl-color-focus` ring,
    inset so it does not overlap adjacent rows.

- Updated dependencies [9d77095]
  - @protolabsai/design@0.9.0

## 0.59.0

### Minor Changes

- 475941a: `Button` gains a dense `xs` size — a 20px icon square for packed toolbars.

  The size scale was `sm` (26px) / `md` (30px), so surfaces that wanted a tighter icon
  button hand-rolled the chrome instead of adopting `Button` — three console toolbars had
  independently converged on a bespoke ~20px button. `xs` closes that gap.

  The glyph scales to 14px so it doesn't crowd the smaller box, and the 20px visual square
  keeps a 24×24 pointer target (WCAG 2.5.8, AA) via a transparent centered overlay — so the
  dense look doesn't cost the touch/click target. Toolbars should still space `xs` buttons
  ≥4px apart so adjacent targets don't fully overlap.

- 4886fd2: `Drawer` gains `side="top"` and `side="bottom"` — full-width sheets that slide in
  from the top/bottom edge (mobile bottom-sheet), alongside the existing `left`/`right`
  columns.

  Previously `side` was `left | right` only, so anything wanting a bottom sheet had to
  hand-roll the overlay and re-implement the focus trap, Esc/backdrop dismiss, scroll-lock,
  and `<body>` portal that `Drawer` already owns.

  Also adds a `size` prop — the extent along the slide axis (width for `left`/`right`,
  height for `top`/`bottom`), capped by CSS (85dvh) so a sheet never exceeds the viewport.
  `width` stays as a deprecated alias for `size` on the horizontal sides.

- e30283f: ThemePanel "Copy DTCG" export — serializes the effective theme (base + live overrides, dark and light) as W3C DTCG design-tokens JSON: color tokens grouped under color.brand/accent/surfaces/text/status/borders, radius + border-width under dimension, light-mode values mirrored under a "light" key tagged with `$extensions.mode`.
- 7f8b196: `ThemePanel` gains live WCAG contrast guardrails.

  As the operator edits colors (or switches presets), the panel now computes WCAG 2.x
  contrast ratios via culori luminance for the four pairings body text actually renders
  in — fg/bg, fg-muted/bg, fg-on-accent/accent, and fg/bg-raised — and shows a compact
  badge per pair with the pass level (AAA / AA / AA-large / FAIL) and the ratio. Failing
  pairs get the warning badge tone; the badges are advisory only and never block a pick.

  `contrastRatio`, `wcagLevel`, and `CONTRAST_PAIRS` are exported from
  `@protolabsai/ui/theming` so hosts can run the same checks programmatically.

- 65e0db5: ThemePanel: import a generated palette (`{mode, overrides}` JSON) with a pre-apply preview. An operator can paste an agent-generated palette blob, click Preview to see a swatch per color override plus the four WCAG contrast badges computed over the incoming palette (incoming overrides layered on the incoming mode's base, not the live document), then explicitly Apply — which commits through the same setProperty + persistence path as a preset. Parsing never throws and surfaces a legible, associated (`aria-describedby`) and announced (`role="alert"`) inline error for malformed JSON, a wrong `mode`, a non-`--pl-` key, or a non-string value. Contrast badges remain advisory and never block Apply.

## 0.58.0

### Minor Changes

- 834cb5e: `TabBar` gains `addDisabled` (and `addDisabledLabel` for the tooltip).

  The "+" previously took `onAdd` with no way to disable it, so a host where adding is
  sometimes a no-op had no way to say so — the button stayed live and the click silently did
  nothing, which reads as broken rather than unavailable.

  The motivating case: a chat tab strip that reuses an existing pristine blank tab instead of
  creating a duplicate. When the blank is already the current tab there is nothing to create,
  and "+" should dim. `addDisabledLabel` lets the host explain why ("This chat is already
  empty") rather than repeating the generic add label.

## 0.57.0

### Minor Changes

- 6b3ccd9: Touch-input floor for every `.pl-*` control (`styles/touch.css`).

  The system was built hover-first. On a phone it shipped no form control at >=16px (so iOS
  Safari zoomed the viewport on every focus), no tap-highlight suppression, no `touch-action`
  outside dnd-kit's `none`, no `:active` states anywhere — the only press feedback in the
  system was `:hover`, which touch never delivers — and composer send/attach/stop at 30x30,
  attachment chip-remove at 18x18, dialog close at 24x24, all under the 44px HIG minimum.

  Gated on `@media (hover: none)`, the idiom already used by `ai.css` and `markdown.css`, so
  this keys off input capability rather than viewport width and hover-capable narrow windows
  keep the compact look. Hit targets grow via an `::after` overlay rather than by resizing the
  boxes, so dense toolbars don't reflow for existing consumers.

  Also in this release:
  - `env(safe-area-inset-*)` on `.pl-mobilenav` and `.pl-drawer` (ungated — the insets resolve
    to `0px` off-device). Consumers were patching the nav inset downstream; it belongs here.
  - `.pl-dialog` and `.pl-cmdk__panel` gain `dvh` max-heights with `vh` fallbacks. With `vh`
    alone they overshoot the visible viewport on mobile and their footers — the confirm/cancel
    row — sit under the URL bar.
  - `overscroll-behavior: contain` on `.pl-dialog__body`, `.pl-drawer__body` and
    `.pl-appshell__mobile-stage`. The `body { overflow: hidden }` lock in `overlays.tsx` does
    not stop iOS touch-scroll chaining; this does.
  - The markdown TABLE toolbar gains the `(hover: none)` fallback its image-toolbar sibling
    already had — it was unreachable on touch.

## 0.56.0

### Minor Changes

- 9f1a639: `Dialog` and `Drawer` now portal to `<body>`, matching `Lightbox`.

  Previously they rendered in place, so an overlay opened from inside a scoped surface
  became a DOM descendant of it — and that surface's scope-local `.pl-dialog__*` /
  `.pl-drawer__*` rules silently applied to every overlay opened from within it, not
  just its own. In protoAgent, a Settings surface styling `.pl-dialog__body` reached
  four unrelated nested dialogs, rendering them at zero padding with no scroll and a
  forced height. Portalling also keeps a `position: fixed` overlay from landing under a
  transformed ancestor.

  **Heads up — this relocates every dialog and drawer in the DOM.** Two things to check
  when you upgrade:
  - **Scoped styling of overlays no longer applies.** If you style `.pl-dialog__*` or
    `.pl-drawer__*` from an ancestor selector, that rule now misses. Pass `className`
    and select on it instead (it rides the `.pl-dialog` / `.pl-drawer` element itself) —
    which also targets only the overlay you meant.
  - **Tests asserting DOM position.** Overlays are now children of `<body>`, not of the
    component that rendered them; queries scoped to a container won't find them.

  Event handlers, context, focus trap, Esc/backdrop close, and body scroll-lock are all
  unchanged — React portals keep events and context flowing through the React tree.

## 0.55.1

### Patch Changes

- e0158cd: `<Markdown>`: stop rendering currency amounts as LaTeX. remark-math's single-`$` inline math meant two `$` amounts in one paragraph ("$180M … $600M") parsed the span between them as math. The DS now escapes a `$`before a digit by default (a currency guard consumers couldn't apply themselves, since the`remarkPlugins`prop only appends). Genuine`$x^2$`inline math and`$$…$$`display math are untouched. New`math`prop as the escape hatch:`math={{ singleDollar: false }}`for strict`$$…$$`-only math, or `math={{ currencyGuard: false }}` for raw remark-math behavior. Closes #456.
- Updated dependencies [e0158cd]
  - @protolabsai/design@0.8.0

## 0.55.0

### Minor Changes

- 252e048: `<Markdown>` images get a top-right action cluster — **download**, **fullscreen**, **open in new tab** — hover/focus-revealed (always visible on touch), gated per-surface by the new `imageControls` prop (all on by default), closing the documented "image download isn't part of `controls`" asymmetry (upstream protoAgent#1960).

  The kit now owns image rendering: an internal `MarkdownImage` replaces streamdown's built-in image component (preserving the stable `data-streamdown="image-wrapper"/"image"/"image-fallback"` hooks and the load-error → fallback behavior, and porting the built-in download's fetch→blob→save semantics with a `window.open` fallback). Fullscreen opens the new **`Lightbox`** export in `@protolabsai/ui/overlays` — a lean body-portaled image overlay (image at up to 96vw × 96vh, Esc/backdrop/× close, focus trap, scroll lock) styled by globally-loaded `pl-*` rules, so it works from inside the markdown scope where streamdown's own fullscreen chrome couldn't be themed.

## 0.54.5

### Patch Changes

- Updated dependencies [575945d]
  - @protolabsai/design@0.7.2

## 0.54.4

### Patch Changes

- 31d4fee: Fix AppShell sortable rail click mis-targeting: dnd-kit's residual identity transform (`translate3d(0,0,0)`) no longer creates a stacking context on idle rail buttons, so clicking a mid-rail item activates that item instead of the one above it. Drag/keyboard reorder unaffected.

## 0.54.3

### Patch Changes

- Updated dependencies [6a7664c]
  - @protolabsai/design@0.7.1

## 0.54.2

### Patch Changes

- 887b42b: Fix `@protolabsai/ui/markdown` being unconsumable: `streamdown` and `@streamdown/code`
  were declared as **optional** peerDependencies, but `markdown.tsx` imports them
  unconditionally — so any consumer that compiles the source (the package exports raw
  `src/*.tsx`) hit `Cannot find module '@streamdown/code'`, since npm/pnpm don't
  auto-install optional peers. Promote both to regular `dependencies` (dropping the now
  mismatched `peerDependenciesMeta`), so the published package brings its own markdown
  deps. `shiki@3` rides in transitively via `@streamdown/code`; `react`/`react-dom`
  remain peers.

## 0.54.1

### Patch Changes

- 39b2951: `Markdown`: restore code-block syntax highlighting under streamdown 2.5.

  streamdown 2.5 removed its built-in Shiki highlighter (the plugin moved to the separate `@streamdown/code` package) and dropped the old `.shiki` DOM wrapper. `<Markdown>` only passed `shikiTheme`, which does nothing without a code plugin — so every consumer rendered code as raw, uncoloured spans (`--sdm-c: inherit`). protoLabsAI/protoAgent#1624.
  - **Wire the highlighter.** `<Markdown>` now builds `@streamdown/code`'s Shiki plugin from `shikiTheme` (streamdown reads the plugin's `getThemes()` over the prop, so a consumer's `shikiTheme` still takes) and passes it via `plugins`. `@streamdown/code` is a new **optional peer** alongside `streamdown` — install both: `npm i streamdown @streamdown/code`. Shiki lazy-loads one grammar chunk per language on demand, so it never lands in the initial bundle.
  - **Fix the token CSS.** Replaced the dead `.shiki` rule with selectors matching streamdown 2.5's real token DOM (`[data-streamdown="code-block"] code span`, reading `--sdm-c` / `--shiki-dark`). Now **theme-aware**: the code well tracks `--pl-color-bg-inset` (dark `#060608` / light `#eef0f4`), so tokens use Shiki's light palette in light themes and the dark palette in dark — the old force-dark rule would have painted near-white tokens on the light well.

  Live Mermaid (`renderMermaid`) is broken the same way in 2.5 and additionally needs the `@streamdown/mermaid` plugin — tracked separately; it stays off by default.

## 0.54.0

### Minor Changes

- 3845043: Add `Banner` — a prominent, app-level status strip. A louder cousin of `Callout`:
  full-width, tinted to the `Status` tone, with an optional `action` slot (a call-to-action
  button) and an optional `onDismiss` (renders a ✕). Built for transient app state at the
  top of a surface — e.g. "agent stopped — [Start]" — where `Callout` is for inline notes.
  Exported from `@protolabsai/ui/primitives`; styled via `.pl-banner` in the primitives CSS.

## 0.53.1

### Patch Changes

- 6b0cf78: `Markdown`: make tables container-responsive and own the code-block axis.
  - **Tables** are now mobile-first and query their **container** (`table-wrapper` gets `container-type: inline-size`), so a table adapts to the width of the _column_ it renders in — compact in a narrow chat panel, roomier in a wide doc viewer — rather than the viewport. Font/padding step up at 30rem and 48rem; the inner scroller still keeps wide tables scrolling, never clipped.
  - **Code blocks** now set `display: flex; flex-direction: column` themselves. streamdown emits `flex flex-col`, but a consumer's Tailwind build may only generate `flex` — without `flex-col` the block fell back to flex-row (header beside the code, overflowing narrow panels). The DS no longer depends on the consumer generating `flex-col`.

  Lets protoAgent drop its interim console-side overrides (protoLabsAI/protoAgent#1616, #1618) once it bumps. Closes #382.

## 0.53.0

### Minor Changes

- 607fc50: `AppShell` + `TabBar`: expose context-menu hooks for the surrounding chrome, not just items.
  - **`AppShell.onRailBackgroundContextMenu(side, e)`** — fires on a right-click of _empty_ rail space (e.g. a "restore hidden views" menu). Only fires when the click misses a `.pl-rail__btn`, so it never overlaps the per-item `onRailContextMenu`. Wired on both the static and sortable rails.
  - **`TabBar.onTabContextMenu(id, e)`** — a per-tab right-click callback, id-addressed so consumers don't have to sniff DOM order to recover which tab was clicked.

  Both are additive/optional — no change for current consumers. Lets the protoAgent operator console (ADR 0036) drop its `pl-*`-classname event-delegation + sibling-index workaround. Closes #340.

## 0.52.1

### Patch Changes

- f90944e: `Markdown`: default `lineNumbers` to `false`. streamdown 2.5 defaults it to `true` and renders the line-number gutter purely via `before:` Tailwind utilities with no `data-streamdown` hook — so the DS can theme neither the gutter nor the classes (consumers deliberately don't scan `node_modules/streamdown` into Tailwind), and every code block rendered with an unstyled gutter that shoved the code sideways. The DS now overrides the default off; pass `lineNumbers` explicitly to opt back in. Closes #376.

## 0.52.0

### Minor Changes

- 0dda276: `SecretInput`: a password field with a reveal toggle — a trailing eye button swaps the value between masked and plain text. Same props as `Input` (`type` is managed internally; the toggle is `tabIndex={-1}` so tab order skips it). For API keys, tokens, and secrets where an operator needs to verify what they typed or pasted.

## 0.51.0

### Minor Changes

- 23d5315: `Input`: add an optional `icon` prop — a leading glyph (e.g. a search icon) shown inside the field's left padding. The input reserves room for it and the wrapper carries the consumer `className` (width/flex), so an icon search box no longer needs a hand-rolled icon + bare-`<input>` wrapper. No change when `icon` is omitted.

## 0.50.0

### Minor Changes

- b9eacc3: `Button`: add a `loading` prop — shows a spinner, disables the button, and sets `aria-busy`. An icon button's glyph is replaced by the spinner; a text button keeps its label with the spinner leading it. Reuses the DS spin animation, with the moving arc tracking the button's text color so it reads on every variant (including `primary:hover`, where the fill inverts). Lets consumers drop hand-rolled `busy ? <Spinner/> : <Icon/>` swaps and their own spin keyframes.

## 0.49.1

### Patch Changes

- 9e8756f: Marketing prose (`.pl-prose`): accent-colored links, bordered inline-code chips, code blocks with a defined border + soft lift, and styled tables (bordered cells, raised header row). Brings the public blog body closer to the CMS preview.

## 0.49.0

### Minor Changes

- 92e5c7a: `ToastProvider`: add a `position` prop to anchor the toast stack to any corner — `"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"` (default `"bottom-right"`, unchanged behavior). The newest toast always appears nearest the anchored edge (top-anchored stacks grow downward, bottom-anchored grow upward). Apps no longer have to override `.pl-toast-stack` in their own CSS to move toasts. Exports a `ToastPosition` type.

## 0.48.3

### Patch Changes

- 9297d84: plugin-kit: `initPluginView` now posts `protoagent:ready` to the parent console on
  startup. A plugin page registers its `message` listener asynchronously (it
  dynamic-`import()`s the kit, then calls `initPluginView`), so the console's `protoagent:init`
  (bearer + theme), which it sends on the iframe's `load` event, can land before the
  listener exists and be dropped — leaving the view on the kit's default theme until a
  manual theme switch. The console re-sends `protoagent:init` on this ready ping, closing
  the race so views theme correctly on first paint. Best-effort and side-effect-free in a
  top-level/detached context.

## 0.48.2

### Patch Changes

- 6f2b7b0: Eyebrow now owns its bottom spacing. Section labels (`Tools`, `Experiments`, `Recent`, hero kickers) were sitting flush against the heading, intro, or table directly below them — the gap was accidental, supplied by whatever followed, and absent wherever content sat right under the eyebrow (e.g. the marketing homepage sections). `.pl-eyebrow` now carries a `margin-bottom`; every element that follows it already sets `margin-top: 0`, so there's no doubling.
- f5fb533: Stats derives its desktop column count from the number of Stat children, so a 3-stat row renders a clean 3-up instead of leaving a trailing gap in the fixed 4-column grid. Falls back to 4 columns when the count is unavailable. No call-site changes needed.

## 0.48.1

### Patch Changes

- 01c9af4: markdown: fixes to the 0.48.0 renderer after reviewing it against streamdown's real output.
  - **Chrome layout** — streamdown positions its action buttons with Tailwind utilities that are inert in a non-Tailwind DS, so code/table/image/mermaid copy·download·fullscreen buttons fell out of place. Re-pin every action cluster; one broad `button:not([data-streamdown="link"])` rule themes any chrome button.
  - **Links** — streamdown renders links as `<button>` when its safety gate is on, whose UA chrome showed through as a box. Reset it so links read as links (covers footnote refs/backrefs).
  - **Math** — streamdown bundles no math; wire `remark-math` + `rehype-katex` into the defaults (spreading streamdown's own defaults back so GFM survives). `katex/dist/katex.min.css` stays opt-in for glyphs.
  - **Mermaid off by default** — fences render as a themed code block (mermaid is the heaviest dep and can lock up the tab on re-render / failed render). Opt into live diagrams with the new `renderMermaid` prop.
  - **Chat-sensible defaults** — chrome `controls` are copy-only (download + fullscreen off — fullscreen opens a portal the DS can't theme); the external-link confirm gate is off (links open in a new tab; XSS hardening is separate and stays on). All overridable.

## 0.48.0

### Minor Changes

- b271466: markdown: add `Markdown` — a brand-styled streaming-markdown renderer for AI output (`@protolabsai/ui/markdown`, also re-exported from `./ai`). Wraps [streamdown](https://github.com/vercel/streamdown) (streaming-hardened markdown, Shiki code highlighting, Mermaid, KaTeX, GFM) and themes **both** the prose and streamdown's interactive chrome — code copy/download, the table action bar + fullscreen, mermaid actions — to `--pl-*` via streamdown's stable `[data-streamdown="…"]` hooks. No Tailwind reliance, so consumers drop hand-rolled `.markdown` CSS and direct streamdown use; the chrome now reads as the DS quiet icon button instead of bare floating boxes (#297).

  `streamdown` is an **optional peer** — install it where you render markdown; its engine (Shiki + Mermaid + KaTeX, the heaviest dep in the tree) only loads for the `./markdown` entry, so plain `Message`/`Conversation` consumers don't pay for it. Math (`katex/dist/katex.min.css`) and the streaming token-fade (`streamdown/styles.css`) stay opt-in stylesheets. Code wells render the dark Shiki palette in both themes; pass `shikiTheme` to change. Closes #298 (and folds in #297).

## 0.47.1

### Patch Changes

- 54352f7: ToolCardSummary: the chip now shows a resting border + raised fill (reads as a card at
  rest, not only on hover) — matching the surrounding ToolCards.

## 0.47.0

### Minor Changes

- 27b518a: ToolCard: add `ToolCardSummary` — a collapsed, expandable chip that folds a run of
  settled tool-call cards into one row ("6 tools" / "6 tools · 1 failed") with an aggregate
  status glyph. Lets a streaming-tool consumer spotlight the active card and recede
  finished work without hand-rolling the collapse. The host decides what's settled; the DS
  stays policy-free (same contract as `status`/`icon`).

## 0.46.0

### Minor Changes

- f802d1d: `Tooltip` is now collision-aware. It was a CSS-only bubble (`pl-tip`, absolutely positioned, no portal) that clipped when its trigger sat near a viewport edge — e.g. a button in the corner of a utility bar. It's now backed by Radix Tooltip: portaled, with `side` as the _preferred_ edge that auto-flips/shifts to stay on screen (`collisionPadding`), matching the collision behavior `Popover` already had.
  - Same default API (`label`, `side`, `children`) — drop-in. New optional props: `align`, `sideOffset`, `collisionPadding`, `delayDuration`.
  - Self-contained: no app-root `TooltipProvider` required (each instance scopes its own).
  - The trigger wraps `children` in a span, so it anchors any child — **including disabled buttons** (which don't emit pointer events themselves), which the old version couldn't.
  - An empty `label` now renders the child bare instead of an empty bubble.

  Adds `@radix-ui/react-tooltip` as a dependency.

## 0.45.3

### Patch Changes

- 22a3f4d: Fix interleaved-reasoning spacing: bump .pl-message\_\_body gap to --pl-space-2 token and remove .pl-reasoning self-margin so children space uniformly via the container gap.

## 0.45.2

### Patch Changes

- Updated dependencies [28eb226]
  - @protolabsai/design@0.7.0

## 0.45.1

### Patch Changes

- 5e4213f: Tabs: the active tab's underline now uses `--pl-color-accent` instead of `--pl-color-fg`, matching `.pl-tabbar__tab--active`. Active tabs across tabbed surfaces now read as the brand-accent underline rather than a plain white one. No API change.

## 0.45.0

### Minor Changes

- 59e03c3: forms: add `DropdownSelect` — a themed, popover-backed single-select. The native `Select`'s _open_ option list is OS-drawn and ignores `--pl-*` (an OS-dark popup in dark mode); `DropdownSelect` renders the list as a Radix-portaled `.pl-menu` popover, so it follows the theme and matches the console like `Menu` does. Controlled via `value` / `onValueChange` with an `options` array; the trigger reuses the `.pl-select` closed-control styling so it drops into a `FormField`, and `name` mirrors the value into a hidden input for native form submission. The native `Select` stays for plain forms where OS chrome is fine. (#274)
- 59e03c3: ai: `Reasoning` gains a `surface` prop (`"inset"` | `"subtle"` | `"raised"`). The block hardcoded `--pl-color-bg-inset` — the darkest surface — which is _below_ a raised chat panel, so inline in a stream it read as a recessed hole. The default stays `"inset"` (correct on the page ground); pass `surface="subtle"` (or `"raised"`) to lift it to a quiet "thinking" surface that sits at or above the panel. Implemented via a component-scoped `--pl-color-reasoning-bg` var, so consumers can also set an arbitrary background without overriding the whole rule. (#273)

## 0.44.2

### Patch Changes

- 342eb82: CommandPalette: Escape now reliably pops back from inline plugin (iframe) views and when focus has fallen to the body after a morph. The host listens for Escape at the window level (not only the panel's `onKeyDown`), and `pluginView` wires Escape inside the same-origin iframe straight to `back()` and focuses the frame on open. Cross-origin frames degrade gracefully (the window-level Escape still covers panel focus).

## 0.44.1

### Patch Changes

- ba97b8f: Fix `plugin-kit.js` usage docs: it ships as an ES module, so the advertised classic `<script src>` + `window.protoPluginView` global path is impossible (a non-module script tag fails to parse the top-level `export`s). Document dynamic `import()` as the no-build pattern; the global stays as a devtools-poking convenience set on module load. Comment-only — no behavior change. (#224)

## 0.44.0

### Minor Changes

- fb60bad: Add `CommandPalette` — a morphing ⌘K command palette on a plugin-extensible registry.

  Commands, async search providers, and views register into `createPaletteRegistry()`; the body morphs between views (framer-motion layout). Views are native React (`commandsView`/`chatView`/`notepadView`) or sandboxed iframes via `pluginView()`, which runs the `protoagent:init`/`theme` handshake so a plugin's own page themes itself inside the palette. `presentation` serves three shells from one component: `overlay`, `inline`, `fullscreen`. Adds `framer-motion` as a dependency.

## 0.43.0

### Minor Changes

- f34ffa9: `TabBar` gains opt-in drag-to-reorder via a new `onReorder` prop. When set, tabs become draggable (pointer drag, 5px slop so a click still selects) and `onReorder(next)` fires with the reordered items on drop. It coexists with `onClose` / `onRename` / `onAdd`: the close ✕ and a mid-rename tab don't start a drag. Keyboard select (Enter/Space) is preserved; keyboard-driven reordering is a follow-up. Without `onReorder` the strip is byte-for-byte unchanged (no dnd-kit overhead, touch scrolling intact). Built on the dnd-kit already in the DS (same stack as the AppShell rails).

## 0.42.0

### Minor Changes

- 476e9d4: AI kit: queue-while-working (mid-turn steering) support. `PromptInput` gains a `busy` mode that keeps the field live while a turn streams — Enter/Send routes to a new `onQueue` (instead of `onSubmit`), the send button stays "Send", and a self-contained Stop control renders beside it when `onStop` is given. This replaces the awkward `loading` toggle (which swapped Send→Stop and disabled the field) for chat surfaces that let a user steer a running turn. `Message` gains a `queued` state (`queued`, `queuedLabel`, `onCancel`) — a dimmed pending bubble with a spinner and an optional ✕ to cancel before the steer is consumed. Together they let a consumer drop hand-rolled steering UX. The simple `loading` mode is unchanged and still available for one-shot composers.

## 0.41.0

### Minor Changes

- 071ca7b: Two new form components, closing the gaps the setup-wizard audit surfaced (#254, #255):
  - **`FormField`** — label + an arbitrary control (`Select`, `Combobox`, password `Input`, an input with an adjacent `datalist`). `Field` renders its own input and can't host these; `FormField` slots `children` with an optional `hint` below, reusing the `pl-field` label styling so it matches `Field`.
  - **`RadioCard` / `RadioCardGroup`** — a single-select set of pressable cards (optional icon + title + blurb) in an auto-fit grid (`min` sets the column floor). Active state uses `--pl-color-accent`. For option pickers where plain radios are too small — runtime/persona choosers, plan tiles.

### Patch Changes

- 250eeca: RadioCardGroup falls back to a generated `name` (`useId`) when one isn't supplied, so the native radios always share a group — arrow-key navigation and single-select work even without an explicit `name`.
- d29b3ca: RadioCardGroup treats an explicit empty `name=""` the same as omitted (falls back to the generated id), so an empty string can't silently break radio grouping.
- d707348: RadioCard now renders a real (visually hidden) `<input type="radio">` instead of a `role="radio"` button — restoring native keyboard arrow-key navigation, roving focus, and form submission via the group's `name`. The card is the input's label.

## 0.40.0

### Minor Changes

- 05859b0: Form controls render in the accent color when active. The switch (on), checkbox (checked), and radio (selected) previously filled with `--pl-color-fg` — the monochrome foreground, near-white on dark — so they ignored a consumer's brand/accent and read as "white." Their active fills now use `--pl-color-accent`, with `--pl-color-fg-on-accent` for the mark (switch thumb, checkmark, radio dot). Off/unchecked states stay monochrome.

## 0.39.1

### Patch Changes

- 2431d68: AppShell bottom dock: fix maximize in hosts that render their header outside the shell. The maximize gesture only fired on an overshoot _past_ the content-collapse point, and that overshoot has room to happen only when the shell renders a `header` (slack above the content row). A host whose topbar lives outside the AppShell (no `header` prop) had no slack, so the panel capped at "content collapsed, util bar still showing" and never went full-screen. Maximize now triggers on **either** signal — the overshoot **or** the handle dragged to the top edge of the frame — so it works regardless of where the host puts its chrome. Adds a `WithBottomDockNoHeader` story reproducing the header-less layout.

## 0.39.0

### Minor Changes

- a6f92ae: AppShell bottom dock: drag it full-screen. The bottom panel is no longer capped at a viewport fraction — it now resizes against the measured frame, so dragging the handle up first collapses the content row (pushing the side rails up as before), then, past that point, **maximizes**: the content row and the util bar both hide and the panel fills the frame. The handle stays pinned at the top — drag it back down to restore. Maximized state is internal to the AppShell; no new props.

## 0.38.0

### Minor Changes

- 2e7a323: app-shell: `AppShell` gains a **bottom dock** — a third surface dock that's a true peer of the side rails, just horizontal. A centered icon rail in the util bar (`bottomItems` + `activeBottom`, click to open) drives a full-width panel above the pinned util bar (`bottomContent` — one active surface, not tabs). A handle on top of the panel resizes/collapses it on the vertical axis (`bottomHeight`/`onBottomHeightChange`, `bottomCollapsed`/`onBottomCollapse`), mirroring the side divider — opening it pushes the rails + content up while the util bar stays put. Fully drag-and-drop: `RailOrder` gains `bottom`, and the bottom rail is a dnd-kit sortable + droppable, so a rail icon drags in from a side and a bottom icon drags back out. `onSelect`/`onRailContextMenu` widen to include `"bottom"`. Additive — existing consumers are unaffected (the `bottom` array is simply empty).

## 0.37.0

### Minor Changes

- f15df68: menu: `MenuItem` gains an optional `action` slot — a trailing secondary control (icon + `aria-label` + `onClick`) for rows that carry a primary action (the row's `onSelect`) plus a second one, e.g. "switch to agent" vs. "open in a new window". Activating the action does NOT trigger the row's `onSelect` or close the menu. Closes #241; unblocks adopting DS `Menu` in consumers that hand-rolled a row with a primary + secondary action (e.g. an agent switcher).

## 0.36.0

### Minor Changes

- daeaf56: forms: add `Combobox` — a datalist-backed type-or-pick text input. Unlike `Select`, free text stays valid (the `options` are suggestions, not a membership constraint), so it replaces the raw `<input list> + <datalist>` pattern consumers hand-roll for model/alias pickers. Controlled via `value` / `onValueChange`; the datalist id is generated internally. Closes #240.

## 0.35.0

### Minor Changes

- 915ab5e: AppShell: a divider drag can now shrink the LEFT column all the way to
  `minLeftWidth`, regardless of `maxRightWidth`. The single zero-sum divider made
  `maxRightWidth` double as a floor on the left (on a wide span the left couldn't
  go below `spanW − maxRightWidth` ≈ 50%, springing back when dragged smaller). A
  user drag (and keyboard resize) now respects only the two column mins via a new
  `clampDrag`; `maxRightWidth` still caps default/reopen widths via `clampOpen`.

## 0.34.0

### Minor Changes

- 4ee7c6a: PromptInput: allow submit with attachments but no text. The send button (and
  Enter) now fire when there's typed text **or** at least one pending attachment,
  so an attachment-only message — e.g. dropping an image and hitting send with an
  empty field — is sendable. Previously submit was gated on non-empty text only.

## 0.33.0

### Minor Changes

- 2cc75cf: **PromptInput** — host-extension seams for command palettes and paste-to-attach (all additive, opt-in):
  - `inputRef` — forwarded ref to the underlying textarea (focus it, read the caret for an @-mention / slash menu); merged with the internal auto-grow ref.
  - `onKeyDown` — runs **before** the built-in Enter-to-submit; call `e.preventDefault()` to take over the key, so a host can drive a command-menu / autocomplete from the field (↑/↓/Enter/Esc).
  - `onPaste` — paste handler on the field, for paste-to-attach (the host reads the clipboard).
  - `overlay` — element rendered inside the now-`position: relative` prompt container, to anchor a popover (e.g. a slash-command dropdown above the field).

  No behavior change when the new props are omitted.

## 0.32.0

### Minor Changes

- 62569a1: Expand `@protolabsai/ui/ai` with composer, streaming, and message-action affordances:
  - **PromptInput** — `attachments: PromptAttachment[]` renders removable chips above the field (file glyph / image thumbnail, name, size); `onRemoveAttachment` reveals the ✕; `onAttach` adds a built-in attach button (host owns the picker).
  - **Conversation** now owns its scroll — with `autoScroll` (default) it sticks to the bottom as content streams in and surfaces a **jump-to-latest** button when the reader scrolls up. Give it a bounded height to scroll.
  - **TypingIndicator** — pre-token "assistant is typing" dots (`role="status"`), distinct from `StreamingCursor`; honors `prefers-reduced-motion`.
  - **MessageActions** / **MessageAction** — a hover toolbar (copy / regenerate / thumbs up / down). Plain actions vs toggles (`active` → `aria-pressed`); reveals on hover/focus, always-on for touch, `pinned` to keep it shown.

  All presentation-only (host owns data), `--pl-*` token-driven, no new dependencies.

## 0.31.0

### Minor Changes

- 2fb08a0: AppShell: the divider and reopen handles are now grab-and-drag only for pointer interactions — click/tap open/close toggling lives on the rail icons (the host's `onSelect`). Keyboard reopen (Enter/Space on a collapsed edge) is unchanged.
  - Removed the divider's double-click-to-collapse.
  - Removed the reopen handle's tap-to-open shortcut (a click that doesn't drag the side past its collapse threshold no longer pops the panel open).

  Dragging the divider fully toward one side collapses that side (and grows the other to fill); dragging a collapsed edge sizes it back open. This drops the overlapping click affordances that made the handle feel ambiguous next to the icon toggles.

## 0.30.0

### Minor Changes

- 1afad76: Add `SideNav` to `@protolabsai/ui/navigation` — vertical section navigation (the settings-IA rail; closes #225).

  The vertical sibling of `Tabs`: same controlled API (`active` + `onSelect`) and same `TabItem` slots (`icon`/`badge`/`disabled`/`locked`). Pass flat `items` or `groups` for labeled clusters; `header` pins content above the rail (e.g. a segmented scope toggle); `responsive` collapses the rail to a `<select>` when its container is narrow (container query, mirroring responsive `Tabs`). All `--pl-*` token-driven, no new dependencies.

### Patch Changes

- Updated dependencies [d1cbc61]
  - @protolabsai/design@0.6.0

## 0.29.0

### Minor Changes

- f5d7a2a: Add `@protolabsai/ui/ai` — first-pass AI/chat component module.

  `Conversation`, `Message`, `StreamingCursor`, `Reasoning`, `CodeBlock`, `ToolCall`, `PromptInput`, `Suggestion`. All `--pl-*` token-driven, no new dependencies.

## 0.28.0

### Minor Changes

- 931c23c: Add `variant="segmented"` to `Tabs` — a pill-style scope toggle for binary/few-way mode selection. Uses `role="group"` + `aria-pressed` semantics (not `tablist`/`tab`). Closes #218.

## 0.27.0

### Minor Changes

- 29ba44a: Add OS-adaptive light theme and 7 new theme presets.

  **@protolabsai/design**: fix two missing tokens — `--pl-space-5` (20px) and `--pl-font-weight-semibold` (600), both were referenced in `splash.css` with no definition.

  **@protolabsai/ui**: export `BUILTIN_PRESETS` and expand from 4 to 10 starter themes — Steel, Walnut, Midnight, Rose, Ocean, Stone Light, and Claudia (warm charcoal + coral accent, a tribute to Claude Code desktop). Marketing site and VitePress docs theme now follow OS `prefers-color-scheme` instead of being locked to dark.

### Patch Changes

- Updated dependencies [29ba44a]
  - @protolabsai/design@0.5.1

## 0.26.2

### Patch Changes

- 6c5d340: AppShell: drop the drag overlay added in 0.26.1 — it covered the divider handle and
  swallowed the second click of a double-click, breaking double-click-to-collapse. The
  iframe-drag fix stays via `.pl-appshell-frame--dragging iframe { pointer-events: none }`:
  the window keeps the gesture when the pointer crosses a plugin iframe, and the `col-resize`
  cursor still shows over the iframe (inherited by the column behind it). Resizing over
  plugin iframes stays smooth; double-click-to-collapse works again.

## 0.26.1

### Patch Changes

- 9122310: AppShell: fix the janky divider drag and lost collapse when a panel hosts an iframe.

  The divider/reopen gesture tracks the pointer on **window** listeners, so an iframe in
  a panel (a plugin view, an embedded doc) captured `pointermove`/`pointerup` the instant
  the pointer crossed it — the column stopped following the pointer (stuttery drag) and the
  pointer-up that **commits a collapse** was swallowed, so the panel "didn't close right."
  It felt smooth in Storybook only because the stories used plain `<div>`s.

  While a gesture is live we now lay a transparent fixed **drag overlay** over the shell:
  it keeps the pointer on the window and carries the `col-resize` cursor over iframes (which
  the frame's `cursor` alone can't reach). Iframes are also made `pointer-events: none` for
  the duration as a belt-and-suspenders guard. Added a `WithIframePanels` story so the iframe
  case is exercised in Storybook going forward.

## 0.26.0

### Minor Changes

- 625d07d: **plugin-kit**: `apiFetch` is slug-aware — fleet-proxy-safe by default (#208).
  - A view under the protoAgent fleet proxy (ADR 0042) lives at `/agents/<slug>/plugins/<id>/...`; a root-absolute `apiFetch("/api/plugins/<id>/x")` used to escape the proxy and silently hit the **host** agent. `apiFetch` now derives the slug-aware base from the page's own pathname (the prefix before `/plugins/`) and prepends it, so the same call reaches the right agent in the host window and under the proxy.
  - New export **`apiUrl(path)`** (also on the `window.protoPluginView` global) for asset URLs and anything else that needs the base. Full URLs, relative paths, and already-prefixed paths pass through untouched — existing manual-base callers don't double-prefix.

## 0.25.0

### Minor Changes

- 2052518: **BootGate**: failed state + own live-region (#203).
  - `state?: "loading" | "failed"` (default `"loading"`) — `failed` hides the spinner (a spinner beside error copy + Retry reads as still-trying) and adds `.pl-bootgate--failed` as a styling hook.
  - The root now carries `role="status" aria-live="polite"`, so screen readers announce `title`/`detail` swaps ("Starting…" → "isn't responding") without a host wrapper.

  Lets protoAgent drop its live-region wrapper and the known failed-state spinner delta.

- 4e01ed6: **TabBar**: `responsive` prop — container-query collapse, parity with `Tabs` (#204).
  - `responsive?: boolean` wraps the strip in `.pl-tabbar-wrap--responsive` (`container-type: inline-size`) and collapses it to a `<select>` + the add "+" below ~26rem of _container_ width (the protoAgent chat-panel breakpoint). Switching and adding survive the collapse; per-tab close / inline rename degrade away while collapsed.
  - String/number badges render in the collapsed options as ` (n)`.
  - Opt-in — non-responsive output is byte-identical.

  Unblocks protoAgent adopting `TabBar` for its chat session tabs (the bespoke frame existed only for the narrow-panel dropdown).

## 0.24.0

### Minor Changes

- ca469a2: Add **Splash** + **BootGate** — boot-time brand surfaces extracted from the protoAgent + ORBIS consoles (both hand-rolled the same thing).
  - **`Splash`** — full-screen brand bumper: logo slot + gradient wordmark + rise entrance. Self-dismisses with `holdMs`, exiting via an opacity fade (`fadeMs`, the ORBIS path) or the View Transitions API (`viewTransition`, the protoAgent path); `once` (a sessionStorage key) shows it a single time per tab session and skips automation. `gradient` (default on) flips the wordmark between the brand gradient and solid.
  - **`BrandGradientDef`** — ships `#pl-brand-gradient` (the `--pl-gradient-brand` stops) so a slotted SVG logo can `fill="url(#pl-brand-gradient)"` to match the wordmark (CSS can't gradient a slotted SVG from outside).
  - **`BootGate`** — cold-start shell: mark + spinner + title + detail + optional action. The host owns the stage/progress logic.

  All slot-driven (icon-agnostic) and `--pl-*` themed, so they white-label. New export `@protolabsai/ui/splash`.

## 0.23.0

### Minor Changes

- 6e6232d: Add **EditableText** — the canonical inline-rename control (label flips to an input in place; Enter commits, Esc cancels, blur commits or cancels by prop; optional `validate`; uncontrolled double-click or controlled via `editing`/`onEditingChange`). Extracted from TabBar's private rename rather than added alongside it: **TabBar now renders `EditableText`** and its bespoke `.pl-tabbar__edit` is deleted — one inline-editor in the DS instead of two. The fleet/session rename surfaces (protoContent #195) can drop their bespoke copies onto this.

### Patch Changes

- aac902d: DS consolidation — collapse duplicated CSS onto shared bases (no API/visual change):
  - **`.pl-count`** (round numeric pill) replaces the three byte-similar copies `.pl-tab__badge` / `.pl-tabbar__badge` / `.pl-rail__badge` (rail keeps a `.pl-count--rail` position delta). Distinct from `.pl-badge` (a text/label pill).
  - **`.pl-iconbtn`** (bare clickable glyph) is the shared base for the close / add / copy / dialog-dismiss / toast-dismiss buttons, each now a size/margin delta instead of a full re-declaration.
  - ToolCard's running spinner reuses the shared `pl-spin` keyframe (dropped its duplicate `pl-toolcard-spin`).

## 0.22.1

### Patch Changes

- a7cfc77: ToolCard: add an optional `actions` header slot — a trailing region (outside the disclosure toggle, so it can hold its own buttons) for a re-run or per-tool affordance. Confirmed nice-to-have from the #187 consumer review; keeps the frame future-proof without a later DS change.

## 0.22.0

### Minor Changes

- 9131865: Add **ToolCard** (#187) — the streamed tool-call disclosure primitive. A sticky-collapsible row with a leading icon, name, duration, and a running→done/error status glyph that expands to a host-filled body slot; `nested` holds child cards for a subagent `task` (indented), and a `ToolSection` helper gives the labelled input/result sections a built-in copy affordance. Presentation only — `status`/`name`/`duration` come straight off the host's `ToolCall` wire type, and the per-tool value rendering (calculator equations, fetched-page previews, KV grids …) stays app-side as the body slot. New export `@protolabsai/ui/tool-card`. Ported from the protoAgent console's 52-class `tool-card-*` family; the ~17 generic chrome classes become the DS frame, the ~25 value-renderer classes stay in the console.

## 0.21.0

### Minor Changes

- 0c37e50: Three components the protoAgent console crew kept hand-rolling (audit #176 re-sweep):
  - **Grid** (#184) — responsive card grid. `min` (auto-fill floor — packs as many columns as fit) or `cols` (a fixed count, or a per-breakpoint `{ base, sm, md, lg, xl }` that cascades) + a token-scale `gap`. Replaces the bespoke `archetype-/subagent-/metric-grid`.
  - **TabBar** (#186) — browser-style session tabs: per-tab close ✕, double-click inline rename, add-new "+". Every callback is optional — absence hides its affordance, degrading to a plain strip. Overflow-scrolls on a narrow window (it does NOT collapse to a `<select>` like `Tabs`, since that can't carry close/rename/add).
  - **Empty** (#188) — additive `icon` / `title` / `description` / `action` slots for the standard centered scaffold; bare `<Empty>body</Empty>` is unchanged.

## 0.20.0

### Minor Changes

- deabf47: AppShell: drag-to-reopen + recoverable collapse, and a collapse that triggers further in. The divider gesture now runs on window listeners and commits collapse only on **pointer-up** — so if a panel closes mid-drag you can drag back out before releasing to recover it. Collapse now fires once a side is dragged below **half its min** (you have to bring it well in, not just nudge past the min), and the panel visibly shrinks past its min toward the edge as you drag. A collapsed side leaves a **reopen handle** at its edge: drag it inward to size the panel back open (VS Code style), or tap / press Enter to pop it to its min width.

## 0.19.1

### Patch Changes

- 0f602e3: plugin-kit: fix the handshake to match the real protoAgent console contract. The console (ADR 0038 theming bridge) posts a **curated** theme — `{ bg, bgPanel, fg, fgMuted, brand, border }` read from its own vars — not the full `--pl-*` set. The previous handshake applied only keys starting with `--pl-`, so against the real console it applied **nothing**. It now bridges the six curated keys onto the `--pl-*` tokens the components read (notably `brand → --pl-color-accent`) and handles the live `protoagent:theme` re-theme message. Verified against protoAgent `PluginView.tsx`, `docs/guides/plugin-views.md`, and `examples/plugins/chat_example`. Doc corrected to match.

## 0.19.0

### Minor Changes

- 41baad4: Add the **plugin-view kit** — a no-build DS bundle for protoAgent plugin iframe pages (ADR 0026 console views). New exports: `@protolabsai/ui/plugin-kit.css` (a flattened single stylesheet: the `--pl-*` token defaults + base + every `.pl-*` component, no `@import`) and `@protolabsai/ui/plugin-kit.js` (the correct handshake — applies the console's full `--pl-*` theme bundle to `:root` and captures the bearer token). Replaces the broken bg/accent-only stub that plugins had copy-pasted. Generated via `scripts/build-plugin-kit.mjs`; how-to at `docs/how-to/build-a-plugin-view.md`.

### Patch Changes

- a9c064f: ThemePanel: fill the container instead of self-constraining. Dropped the panel's `max-width: 440px` and the groups' fixed `max-height: 460px` — the root now fills its container (`height: 100%`) and the token list flexes to take the remaining space and scrolls within it. The host sizes the panel now (wrap it in a sized box to constrain), matching the rest of the DS where components fill and the host bounds.

## 0.18.0

### Minor Changes

- d1e2b6b: AppShell: left-column collapse + symmetric overdrag-to-close resize. New left-column API mirroring the right (`leftCollapsed`, `onLeftCollapse`, `minLeftWidth`) drives the left-panel close button. The divider is now one zero-sum handle — dragging grows one column as it shrinks the other, and overdragging 64px past a column's min toward its rail snaps that side closed (width preserved for restore). The surviving column fills the stage when its sibling is collapsed.

## 0.17.0

### Minor Changes

- da8d5ea: `ThemePanel`: **every color token is now pickable, in any format** — not just 6-digit hex. Previously the swatch picker only appeared for hex tokens; `rgba` (borders, overlay) and `oklch` (light-mode status) tokens were text-only.
  - All parseable colors get the visual picker; lengths (`radius`, `border-width`) stay text-only.
  - A pick is written back in the token's **own format** — `hex` stays hex, `rgb`/`rgba` stays rgb(a) with its **alpha preserved**, `oklch` stays oklch, `hsl`/`oklab` too.
  - The text field still accepts any CSS color in any format, so you can convert a token by typing (e.g. drop an `oklch(…)` into a hex token).

  Adds `culori` for cross-format parsing/conversion (incl. sRGB↔OKLCH).

## 0.16.0

### Minor Changes

- 3cdcc72: Add **`ThemePanel`** (`@protolabsai/ui/theming`) — a live, white-label theme editor and the control surface for the token system.
  - **Live repaint** — every color + shape token (28: brand ramp, accent set, surfaces, text, status, borders, radius, border-width) gets a control; dragging a color picker writes the `--pl-*` var on `:root` and the whole document repaints in real time.
  - **Registry auto-syncs** — derived from `@protolabsai/design/tokens.json` (same flatten as the build), so it always maps the current token set.
  - **Light / dark** — segmented toggle over the existing `data-theme` mechanism.
  - **Presets** — built-ins (protoLabs Dark/Light + example accents) plus user presets saved to `localStorage`; switch back anytime. **Copy CSS / JSON** to export the current overrides.
  - **`applyStoredTheme()`** — helper to apply a user's persisted theme on app boot (call before first paint to avoid flash).

  Persists the current theme to `localStorage` (`pl-theme`), so a chosen theme survives reloads.

## 0.15.0

### Minor Changes

- 8418868: feat(ui): Tabs — opt-in `responsive` (collapse to a dropdown on narrow containers)

  `<Tabs responsive>` collapses the horizontal strip to a `<select>` dropdown when its
  **container** is narrow (a CSS container query — responds to the Tabs' own width, not
  the viewport, so it works inside a narrow panel/split). Adds optional `responsive` +
  `ariaLabel` props; the non-responsive output is unchanged (no breaking change).

## 0.14.0

### Minor Changes

- a540f3b: Phase-2 Tier-1 components — four common gaps, all token-driven (theme + light-mode for free):
  - **`Accordion` / `AccordionItem`** (`/navigation`) — vertical disclosure stack; uncontrolled (`defaultOpen`) or controlled (`open` + `onOpenChange`); ARIA `expanded`/`region`, rotating chevron, `disabled`.
  - **`Progress`** (`/data`) — determinate or `indeterminate` bar; `status` tints the fill (default = brand accent); optional `label` + `showValue` caption; `role="progressbar"`.
  - **`RadioGroup` / `Radio`** (`/forms`) — context-driven group owning `value` / `name` / change; mirrors the Checkbox/Switch label pattern; `role="radiogroup"`.
  - **`Alert`** (`/data`) — inline status banner (icon + title/body, optional `action` + dismiss); the persistent counterpart to the transient Toast and the prose Callout; `role="alert"` for warning/error.

## 0.13.0

### Minor Changes

- ee8ae6f: Add the **white-label AppShell top bar** (#159):
  - **`Header`** (app-shell companion, like `UtilityBar`) — the 48px top bar: brand lockup (logo · `name` · `org` subline) on the left, `status` + `actions` on the right. `name`/`org` are props (white-label by design); `dragRegion` marks it as the desktop window drag region (Tauri `data-tauri-drag-region`).
  - **`Logo`** (primitives) — a token-sized, contained `<img>` brand-mark atom (`src`/`alt`/`size`), the right semantic vs `Avatar` (person/initials).
  - **AppShell `header` slot** — the 48px top row, completing the 3-row shell (header · content · utilityBar). Renders on both desktop and mobile. Presentation-only; the host composes a `Header`.

## 0.12.0

### Minor Changes

- f7ad599: Add the **standard changelog marketing layout** to `@protolabsai/ui/marketing` — a themed release timeline (modeled on the ORBIS/protoAgent marketing changelog), encoded over `--pl-*` tokens so it themes for free in both modes and white-labels.
  - **`Changelog`** (timeline `<ol>` with a spine) → **`ChangelogEntry`** (`version`, `date`, `latest`, `href` — accents the dot + version pill for the latest release) → **`ChangelogChange`** (one line; flat em-dash for **user-facing** notes, or a `tag` of `added`/`changed`/`fixed`/`removed` for a **technical** changelog — same layout, two registers).
  - Latest-release accent uses `--pl-color-accent` (lavender on dark, indigo on light); change-type tags use the status hues.

  Storybook page `Components/Marketing/Changelog` renders both the user-facing and technical variants — the user-facing changelog surface for the docs/marketing site.

## 0.11.0

### Minor Changes

- a4cab62: DS additions:
  - **`Checkbox` / `Switch` now spread `...rest`** onto the inner input (`id`, `name`, `aria-*`, `data-*`), so an external `<label htmlFor>` can associate — unblocks the label/control-grid a11y pattern. Additive, backwards-compatible. (#155)
  - **`Avatar`** (+ `AvatarGroup`) — image or initials-from-`name`; overlapping stack. **`Tag`** — interactive token / removable chip (`onRemove`). Both in `@protolabsai/ui/primitives`, className-only.
  - **AppShell `utilityBar` slot** + **`UtilityBar`** container — the bottom 40px track (third shell row) for global utility actions / status / tickers. Presentation-only slot the host fills; `UtilityBar` is a flex chrome (start cluster · spacer · end cluster) you compose shipped primitives into (StatusDot, Badge, Spinner, Menu). Desktop only — it does not render in the mobile shell.

## 0.10.0

### Minor Changes

- bb8dbcc: Add **`Popover`** (and `PopoverClose`) to `@protolabsai/ui/overlays` — anchored floating content backed by `@radix-ui/react-popover`. The generic primitive under filters, pickers, and comboboxes (vs `Menu` for action lists, `Tooltip` for labels). Collision-aware positioning + outside-click/Esc dismissal handled by Radix; styled token-only over `--pl-*`. Controlled or uncontrolled via `open`/`onOpenChange`, with `side`/`align`.

## 0.9.0

### Minor Changes

- 91b72a3: **AppShell: rail drag-and-drop + cross-rail** (dnd-kit). Drag a surface icon to reorder within a rail, or drag it across to the other rail. The drag overlay keeps the item's badge/dot. Opt-in + controlled: pass `onRailReorder((next: { left: string[]; right: string[] }) => void)` and the rails become draggable; the host persists the new order. Built on `@dnd-kit/{core,sortable,utilities}` with a 6px pointer activation (clicks still select) + keyboard sensor for a11y.

## 0.8.1

### Patch Changes

- Updated dependencies [b6e8213]
  - @protolabsai/design@0.5.0

## 0.8.0

### Minor Changes

- 50a6add: **Restructure into domain modules with subpath exports.** The 1,300-line `index.tsx` / 1,500-line `styles.css` monolith is split into focused domain modules, each its own entry point.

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

## 0.7.0

### Minor Changes

- ebb4c15: Add the **AppShell** convergence — the operator-console shell, lifted from protoAgent's production ADR 0035 dual-rail layout (#142, #143, #144):
  - **`SurfaceRail`** — vertical icon rail both the left and right rails render through. Props-driven `RailItem[]` with `badge` (count, caps at "9+") or `dot` (pulsing). `onContextMenu` is the integration point for the DS `Menu` (right-click → host opens `menuRef.open({x,y})`). Closes #142.
  - **`MobileNav`** — `<768px` shell: bottom quick-bar (first 5 pinned surfaces) + a "More" button that opens the full surface list in the DS `Drawer`. (Dropped the original `lucide-react` icons — the package stays icon-agnostic; the hamburger is an inline SVG.) Closes #143.
  - **`AppShell`** — the composite: `[left rail][left column][resize handle][right column][right rail]`, collapsing to `MobileNav` below `mobileBreakpoint`. **Controlled** — the host owns the surface registry and persists rail order / widths / active state; AppShell owns layout + the resize/mobile mechanics. Resize handle is plain pointer math (clamped `minRightWidth`–`maxRightWidth`, default 280–720) with keyboard `←/→` nudge and full a11y (`role="separator"`, `aria-valuenow/min/max`, `aria-orientation`); `rightCollapsed` hides the right column. Move/reorder stay app-side, driven from the rail context menu (`onRailContextMenu`). Closes #144.

## 0.6.0

### Minor Changes

- 8ec093d: Three more console components from the DS-adoption sweep (#134, #135, #136):
  - **`Button`** — promotes `ghost` and `danger` to first-class `variant`s, adds `size` (`sm`/`md`) and `icon` (square icon-only, pair with `aria-label`). Backwards-compatible; `ConfirmDialog` now uses `variant="danger"` instead of a manual class. Closes #135.
  - **`Skeleton`** / **`SkeletonGroup`** — shimmering loading placeholder: `Skeleton({ width, height, lines })` (a single bar or stacked text lines) + an optional group wrapper. Token-driven, static fill under `prefers-reduced-motion`. Closes #136.
  - **`ScrollArea`** — carries `min-height: 0` (so it scrolls inside flex/grid parents — the classic min-size trap), `overscroll-behavior: contain`, and `scrollbar-gutter: stable`; adds a token `:focus-visible` ring and an optional `ariaLabel` prop that wires `role="region"` + `aria-label` + `tabIndex={0}` together. Closes #134.

## 0.5.0

### Minor Changes

- 159555a: Add three console components from the protoAgent DS-adoption audit (#131, #132, #133):
  - **`Menu` / `MenuItem` / `MenuSeparator` / `MenuLabel` / `MenuSub`** — a dropdown/context-menu primitive backed by `@radix-ui/react-dropdown-menu` (the package's first Radix dependency). Radix owns keyboard nav, focus, and collision-aware positioning; styling is token-only over `--pl-*`. Supports a standard click `trigger` **and** imperative open-at-coordinates via a ref (`menuRef.current.open({ x, y })`) for right-click menus. `MenuItem` takes an `icon`, `disabled`, and `destructive` tone; `MenuSub` nests. Closes #131.
  - **`PanelHeader`** — dense operator-console panel header: `title` + optional `kicker` eyebrow + right-aligned `actions` slot, with a `compact` variant for nested panels. className-only. Closes #132.
  - **`Tabs`** — `TabItem` gains optional `icon` (leading) and `badge` (trailing) slots. Additive and backwards-compatible. Closes #133.

  Decision: hard interactive primitives (menus, popovers) adopt unstyled Radix for behavior and our CSS for styling; simple components stay className-only. No Tailwind.

## 0.4.0

### Minor Changes

- 8d73a36: Add app-grade component primitives (and the tokens they need) so studio dashboards stop hand-rolling the same chrome.

  **`@protolabsai/design` — new semantic surface/overlay tokens** (dark-first, authored semantically so a future light theme can reassign them without touching component CSS):
  - `--pl-color-bg-subtle` — one step above raised; table stripes, list hover targets.
  - `--pl-color-bg-hover` — interactive hover wash on raised/ground surfaces.
  - `--pl-color-overlay` — modal / drawer scrim.
  - `--pl-shadow-popover` — the one UI shadow family (visual-identity reserves shadows for popovers/command palette/dialogs/drawers/toasts).

  **`@protolabsai/ui` — new components**, all className-only over `--pl-*`, theme-ready, with `prefers-reduced-motion` guards:
  - Overlays & feedback: `Dialog`, `ConfirmDialog`, `Drawer`, `ToastProvider` + `useToast`, `Tooltip`.
  - Data & status: `Table`/`THead`/`TBody`/`Tr`/`Th`/`Td`, `StatusDot`, `Spinner`, `ScrollArea`.
  - Form controls: `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`.

  No app adoption in this release — these are staged for protoAgent / protoWorkstacean to consume in a later round.

### Patch Changes

- Updated dependencies [8d73a36]
  - @protolabsai/design@0.4.0

## 0.3.0

### Minor Changes

- 9ffc140: Brand accent shifts from violet to lavender. **Breaking** for anyone referencing the brand color tokens by name.

  The accent moves from the saturated violet `#7c3aed` to lavender `#9b87f2` (`oklch(0.70 0.158 290)`); indigo `#6366f1` stays as the second anchor / gradient end. The brand gradient is now `#9b87f2 → #818cf8 → #6366f1` and the glow halo is re-tinted to the lavender.

  The tokens were renamed to match the brand truth, so the CSS custom properties and Tailwind keys changed:

  | Before                                      | After                                  |
  | ------------------------------------------- | -------------------------------------- |
  | `--pl-color-brand-violet`                   | `--pl-color-brand-lavender`            |
  | `--pl-color-brand-violet-light`             | `--pl-color-brand-lavender-light`      |
  | Tailwind `brand.violet` / `bg-brand-violet` | `brand.lavender` / `bg-brand-lavender` |
  | Tailwind `brand.violet-light`               | `brand.lavender-light`                 |
  | JS `tokens.color.brand.violet`              | `tokens.color.brand.lavender`          |

  Indigo tokens (`--pl-color-brand-indigo`, `--pl-color-brand-indigo-bright`) are unchanged.

  **Migration:** search your repo for `brand-violet` / `brand.violet` and rename to the `lavender` equivalents. If you only consume `--pl-gradient-brand`, `--pl-shadow-glow`, or the `bg-brand-gradient` utility, no code change is needed — the values updated automatically. Note: the SVG assets bundled in `@protolabsai/design/assets` are recolored to lavender; the raster PNGs (neon icon, README banner, 256/512 icons) still carry the legacy violet pending regeneration from source.

### Patch Changes

- Updated dependencies [9ffc140]
- Updated dependencies [fd423f2]
  - @protolabsai/design@0.3.0

## 0.2.0

### Minor Changes

- 89666c9: First registry publish of the brand packages. `@protolabsai/design` (the `--pl-*`
  token system, base CSS, Tailwind preset, assets), `@protolabsai/ui` (React
  primitives), and `@protolabsai/vitepress-theme` are now installable from npm
  (restricted scope, `NPM_TOKEN`) so external repos consume the one brand source
  instead of vendoring token CSS. Unblocks the protoWorkstacean rebrand (protoContent#69).

### Patch Changes

- Updated dependencies [89666c9]
  - @protolabsai/design@0.2.0
