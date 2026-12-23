# @protolabsai/ui-css

## 0.79.2

## 0.79.1

## 0.79.0

### Minor Changes

- 9fe666e: PromptInput: numbered, toned, openable attachments. `PromptAttachment` gains optional `number` (a leading `.pl-prompt__chip-num` badge), `meta` (trailing mono detail), `tone: "info" | "warning"` with a required visible `status`, `label` (accessible name) and `inert`. A new `onOpenAttachment(id)` prop turns each non-inert chip body into a `button.pl-prompt__chip-open`. With `onRemoveAttachment`, Delete/Backspace on a focused chip control removes the chip (`aria-keyshortcuts`), and focus moves to the next chip's ✕, else the previous chip's ✕, else the field. Plain attachments render as before (the ✕ now also carries `aria-keyshortcuts`). New CSS: `.pl-prompt__chip-num`, `-meta`, `-dot`, `-open`, `--info`, `--warning`.
- 713109e: Touch floor for text controls: under `@media (hover: none)`, text buttons (`.pl-btn`, every size), segmented tab pills (`.pl-seg`) and interactive chips (`button.pl-chip`, `a.pl-chip`) get a centred 44×44px `::after` hit area without changing their rendered size, plus transparent tap highlight, `touch-action: manipulation` and an `:active` press state. `.pl-select` (native Select and the DropdownSelect trigger) gets `min-height: 44px`. Hover-capable devices render exactly as before. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the new rules.

### Patch Changes

- 1b55940: Declare `LICENSE` in the `files` field of `@protolabsai/ui` and `@protolabsai/ui-css`. npm already packed each package's LICENSE, so tarball contents are unchanged; the manifest now states it explicitly.

## 0.78.1

### Patch Changes

- Updated dependencies [486b14f]
  - @protolabsai/design@0.15.0

## 0.78.0

### Minor Changes

- aa5f33b: `Empty` gets an `align?: "center" | "start"` prop (default `"center"`). `align="start"` adds the `.pl-empty--start` class for start-aligned, in-list empty states that sit where list rows would be. The default markup is unchanged, and `align` never reaches the DOM.
- 5d97e6e: Add the `.pl-empty--start` modifier: a start-aligned, in-list empty-state layout (`align-items: flex-start`, `text-align: start`, `padding-block: var(--pl-space-4)`) that overrides the centred `.pl-empty--slotted` scaffold when both classes are present. The `.pl-empty`, `.pl-empty__title` and `.pl-empty__desc` font sizes and the `.pl-empty` padding now use type-scale and spacing tokens (`--pl-font-size-sm`, `--pl-font-size-base`, `--pl-space-4`) instead of px/rem literals. Computed values are unchanged. Ships in the ui-css primitives partial and the no-build plugin kit.
- 8f3dc23: Progress gains a meter mode: `role="meter"` labels the track by its visible caption (`aria-labelledby`), clamps `aria-valuenow` to `[0, max]` and carries the real value in `aria-valuetext` (`valueText`, defaulting to "{value} of {max}" plus each mark). New `marks` draw aria-hidden `.pl-progress__mark` threshold ticks (token-coloured, 2px). Default Progress markup is unchanged.
- affb25b: SideNav: add `fit?: "fill" | "content"` (default `"fill"`, unchanged markup). `fit="content"` adds `pl-sidenav-wrap--fit-content`, so the collapsed ghost trigger hugs its label (`flex: 0 1 auto; max-width: 100%`) instead of stretching across a wide header, and still ellipsizes the label when the container is narrower. Tabs is unchanged.

### Patch Changes

- 9869e1a: Light-theme warning progress fill (`.pl-progress__fill--warning`) now uses `--pl-color-status-warning-fg`, so it clears WCAG 1.4.11 non-text contrast (3:1) on the progress track (4.82:1 on light `--pl-color-bg-inset`, up from 2.89:1; dark unchanged at 9.96:1). The progress caption now uses `--pl-font-size-xs` instead of a `12px` literal (value-equal). `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
- 2ec1d9d: Warning-coloured text now uses `--pl-color-status-warning-fg`, so light-theme warning text clears WCAG AA body-text contrast (SC 1.4.3; 5.50:1 on bg-raised, 5.13:1 on bg — up from 3.30:1 / 3.08:1). Applies to `.pl-badge--warning`, `.pl-changelog__tag--changed` and `.pl-toolcard__status--running`. Non-text uses (the badge/tag border tint, alert borders, dots, icons) stay on `--pl-color-status-warning`. `@protolabsai/ui`'s regenerated `plugin-kit.css` carries the change.
- Updated dependencies [46e61dc]
  - @protolabsai/design@0.14.2

## 0.77.0

### Minor Changes

- 8723ebf: Add `FlowNode` + `FlowPort` to `@protolabsai/ui/data`: a presentational, renderer-agnostic graph-node card for node editors (Workflows Studio). Kind tag (agent / code / condition), per-status borders (running/gated/failed/done; skipped is dashed and muted), shape-coded port anchors (text circle, json diamond, branch triangle, control dashed circle) exposed via `data-port-anchor` for a renderer's handles, and a native toggle-button variant with `aria-pressed` and a composed accessible name when `onClick` is passed. Styles ship as `.pl-flownode*` / `.pl-flowport*` in the ui-css data partial and the no-build plugin kit; width overrides via `--pl-flownode-width`.

## 0.76.0

## 0.75.1

### Patch Changes

- 3138c4b: `.pl-btn--danger:hover`: text colour is now `var(--pl-color-fg-on-accent)` instead of `var(--pl-color-bg)`, so the hovered danger button passes WCAG 2.2 SC 1.4.3 in the light theme (4.42:1 → 4.74:1 on `--pl-color-status-error`). Dark theme is unchanged (5.46:1 — the two tokens resolve to the same value there). Background, border and the resting rule are untouched (#687).

## 0.75.0

## 0.74.1

### Patch Changes

- 3281b82: `.pl-dot` no longer shrinks as a flex item (`flex: none`). In a flex row beside
  text that wraps, the dot's width was squeezed below 8px while its height held,
  so it rendered as an oval (seen in the protoAgent GitHub view's issue list at
  narrow widths). The regenerated plugin-kit.css bundle carries the same rule.
  `@protolabsai/ui` bumps alongside via the fixed group.
- 408abf2: ToolCard a11y: the running spinner (`.pl-toolcard__spin`) now stops under
  `@media (prefers-reduced-motion: reduce)` — matching data.css's opt-out for
  `.pl-spinner` and friends — while the static arc glyph plus its
  `aria-label="running"` still signals the call is in flight. The 10px mono section
  labels (`.pl-toolcard__label`, "input"/"result") move from `--pl-color-fg-subtle`
  to `--pl-color-fg-muted`: fg-subtle on `--pl-color-bg-raised` measured 3.84:1
  (dark) / 3.42:1 (light), below WCAG 2.2 SC 1.4.3's 4.5:1 for small text; fg-muted
  clears it (7.24:1 / 7.73:1). Tokens only — `--pl-color-fg-subtle` is unchanged and
  the decorative caret keeps it. The regenerated plugin-kit.css bundle carries both
  rules. `@protolabsai/ui` bumps alongside via the fixed group.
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

## 0.74.0

### Minor Changes

- 9ee395a: TabBar: `TabBarItem.pinned` — a fixed first tab with no close, rename or drag, followed by a
  divider; listed first in the responsive menu and left out of Manage.

### Patch Changes

- bba252e: forms.css now uses the `--pl-font-size-*` type-scale tokens instead of hardcoded
  px literals (`11px` → `--pl-font-size-2xs`, `12px` → `--pl-font-size-xs`,
  `13px` → `--pl-font-size-sm`). Computed sizes are unchanged; the regenerated
  plugin-kit.css bundle reflects the same swap. `@protolabsai/ui` bumps alongside
  via the fixed group.

## 0.73.0

### Minor Changes

- 9832b0b: SideNav: add an additive `collapsed` prop that forces the compact ghost-trigger picker (radio DS `Menu`) at ANY container width, with no section rail. Previously the ghost trigger + radio Menu only appeared with `responsive` set AND the container under ~15rem; `collapsed` renders only that collapsed branch (plus the `header`) regardless of width, for layouts with no room for a rail (e.g. a wide modal header). The wrap gains `pl-sidenav-wrap--collapsed` (CSS: `.pl-sidenav-wrap--collapsed > .pl-sidenav__collapsed { display: flex }`), and `collapsed` wins over `responsive` when both are set. The whole preserved menu contract is reused verbatim — `aria-labelledby` trigger name (visible label + hidden context, WCAG 2.5.3/4.1.2), Radix roving focus / typeahead / Enter-Space-Escape-Home-End, focus return to the trigger on close, disabled/locked rows unselectable, group labels as `MenuLabel` headings. Non-breaking: omitting `collapsed` leaves both responsive and non-responsive output byte-identical.

## 0.72.0

### Minor Changes

- c306683: Add an opt-in `size` prop to `Dialog` (`"default"` | `"wide"`, default `"default"`). `"wide"` adds the `pl-dialog--wide` class, a near-full-screen width — `calc(100dvw - 2 * var(--pl-space-4))` (with a `100vw` fallback) mirroring `.pl-dialog--fill` on the inline axis, so `size="wide" height="fill"` leaves an even `--pl-space-4` margin on all four sides. `"default"`/omitted adds no class, so existing markup is byte-for-byte unchanged, and an explicit `width` prop still wins as the inline width. No new tokens; `a11y` unchanged.
- 564934a: Add an opt-in `fullScreen` prop to `Drawer` (boolean, default `false`). When set it adds the `pl-drawer--full` class and ignores `size`/`width` (no inline extent), turning a top/bottom sheet into a full-screen sheet — `100dvh` tall (with a `100vh` fallback), `max-height: none` to override the 85dvh cap, edge-to-edge (no border/radius), and padded by `env(safe-area-inset-*)` on all four sides so the head/foot clear a notch or home indicator while the body still scrolls. Omitted/`false` leaves markup byte-for-byte unchanged. No new tokens; a11y is unchanged (role=dialog, aria-modal, focus trap, Esc close) — because a full-screen sheet has no backdrop to tap, give it a `title` so it renders a close button.

## 0.71.0

### Minor Changes

- 9b12a45: Add `ImageDropzone` to `@protolabsai/ui/forms` — an image/file picker with three equivalent input paths: click / Enter / Space open a hidden file browser (the always-available non-drag path, WCAG 2.5.7), drag-and-drop, and paste (while focused, via the clipboard files). The chosen file is read to a data URL and handed to `onFile(file, dataUrl)`; a file whose type doesn't match `accept` (default `image/*`) is rejected inline — a DS `Callout` error tone inside a `role="alert"` region — and never reaches `onFile`. The drop target is a focusable `role="button"` named from `label`, with a visible focus ring and an optional `hint`. Passing `value` (a data URL or `src`) switches to a filled preview plus a labelled Clear button (`onClear`); `compact` renders a square thumb-sized slot and reuses `ImageThumb` md for the filled preview. It never renders a free-text media-reference field — picking from history is the consumer's job. Styled with `.pl-dropzone*` over `--pl-*` tokens (inset surface, dashed `border-strong`, accent drag-over border, focus-token ring).
- 1a24e0e: Add `ImageThumb` and `ThumbnailStrip` to `@protolabsai/ui/data`. `ImageThumb` is a square image tile — standalone it renders as a `<button aria-pressed>`, inside a `ThumbnailStrip` it renders as a `role="option"` with `aria-selected` and roving tabindex. It supports `loading` (DS `Spinner` + `aria-busy`), `pruned` (image-less placeholder), `badge`, `starred`, `onSelect`, and `size` (`"sm"` | `"md"`); state conveyed by visual markers is folded into the accessible name (base name is `alt`). `ThumbnailStrip` is a `role="listbox"` with `aria-label`/`aria-orientation` and roving tabindex (exactly one item tabbable): ArrowLeft/Right (and Up/Down) + Home/End move focus, Enter/Space select and call `onValueChange`; `connectors` draws a decorative `→` between items and `branches` renders a count chip. Overflow scrolls horizontally, reusing the DS `ScrollArea` (`.pl-scroll`). Styled with `.pl-thumb*` / `.pl-thumbstrip*` over `--pl-*` tokens (accent selected ring, focus-token focus-visible ring, sizes off the space scale).
- 2b968c4: Add a `Slider` (single-thumb range) primitive to `@protolabsai/ui/forms`, built on Radix Slider. Controlled via `value` / `onValueChange` (DS convention), with `min`/`max`/`step`, an optional visible `label` (or `ariaLabel` when there's no visible label), `showValue` readout, `formatValue` (used for the readout and the thumb's `aria-valuetext`), `size` (`"md"` | `"sm"`), plus `disabled`/`className`/`id`/`name`. The thumb is a real `role="slider"` with full keyboard support and a ≥24×24 WCAG 2.5.8 hit target; styled with `.pl-slider*` classes over `--pl-*` tokens.

### Patch Changes

- 67ba0e0: Ship the MIT `LICENSE` file in the repo root and in each published package tarball (`@protolabsai/ui`, `@protolabsai/ui-css`, `@protolabsai/design`). The manifests already declared `"license": "MIT"` but shipped no license text, so downstream bundles could not satisfy MIT's notice requirement. No code, token, or CSS changes.
- Updated dependencies [67ba0e0]
  - @protolabsai/design@0.14.1

## 0.70.0

### Minor Changes

- 5dd43b3: Markdown: blockquotes in `<Markdown>` now get a hover/focus copy button (the same `CodeBlockCopyButton` and copied confirmation as code blocks) that copies the quote's plain text. It renders on the outermost quote only and is on by default; opt out with `controls={{ blockquote: false }}` (or `controls={{ blockquote: { copy: false } }}`).

## 0.69.1

## 0.69.0

## 0.68.6

## 0.68.5

## 0.68.4

### Patch Changes

- 3fd8698: ConfirmChip: the proposal preview scrolls in whole lines, with scroll shadows. Its box was a fixed height that cut the last visible row in half, and with overlay scrollbars (macOS) that read as clipped text rather than "scroll for more". It now holds exactly six lines, and a soft shade appears at the top or bottom edge only while there's more to scroll that way. A short proposal shows no shade.
- Updated dependencies [3f9ea1f]
- Updated dependencies [ef41b9e]
  - @protolabsai/design@0.14.0

## 0.68.3

## 0.68.2

### Patch Changes

- dd37286: Add a private, pre-public navigation-menu composition (`navigation-menu.internal.tsx`) as foundation A for protoContent#609. It is a minimal, independently usable Radix DropdownMenu root/content that reuses the public Menu's exact positioning contract (`pl-menu`, `modal={false}`, `sideOffset={4}`, `collisionPadding={8}`, `loop`, the Radix available-height cap) and adds a controlled single-select radio group: `RadioGroup` (controlled `value`/`onValueChange`, named `role="group"`) and `RadioItem` (`role="menuitemradio"` + `aria-checked`, rich primary-label slot, decorative icon/badge/check slots that are `aria-hidden` and an explicit label-only `textValue` so none of them pollute the accessible name or typeahead). Radix owns all keyboard navigation, roving focus, typeahead and selection — no custom key loop or new dependency. Ordinary management rows reuse the existing `MenuItem`/`MenuSub` outside the selection group. Focused `menu.css` deltas add a fixed-width accent check slot and a muted badge over existing `--pl-*` tokens, and `dist/plugin-kit.css` is regenerated. This module is not exported from any barrel or `package.json` entry; the public Menu's output, keyboard behavior and API are unchanged. Scoped portals and explicit focus handoff are deferred to later #609 cards.
- 200f193: `TabBar` (responsive): the collapsed branch now opens a themed design-system `Menu` instead of the OS `<select>`. A quiet ghost trigger shows the active session (icon · ellipsized label · fixed down chevron) and opens a menu of radio rows (icon / label / badge / active check) that switch the active tab, plus a per-session management section — outside the radio selection group — that renames or closes a session without ever selecting it (each affordance appears only where its `onRename` / `onClose` callback exists). The existing add "+" stays beside the trigger, and `addDisabled` / `addDisabledLabel` / `addLabel` are unchanged.

  Renaming routes through one shared `EditableText` editor mounted outside the menu and keyed to the editing session — a single mounted/autofocused editor, never one per hidden expanded/collapsed branch. An explicit close-autofocus handoff suppresses the menu's return-to-trigger focus for that one close and hands focus to the editor on mount (deterministic, no `requestAnimationFrame` guess); the editor sits outside both branches so it survives the responsive resize swap and is torn down safely if its session is removed mid-edit.

  Additive and opt-in via `responsive`: no public props change, the non-responsive markup/classes/attributes/order are byte-for-byte unchanged (server output is deterministic and carries no switcher/menu), the responsive expanded strip is unchanged, and the 26rem container threshold is preserved. First navigation consumer of the private Radix `Menu` composition and the IME-safe `EditableText`. Refs #609.

- 775cce8: Menu (#619): focus on menu rows is now visible. The shared `.pl-menu__item` (ordinary `MenuItem`, `menuitemradio` rows, and `MenuSub` triggers) cleared the UA outline and only swapped the background on `[data-highlighted]`, so a focused row read as ~1.1:1 against the row — effectively invisible and short of WCAG 1.4.11. A `:focus-visible` ring in the DS `--pl-color-focus` token now paints when the UA matches `:focus-visible` (measured 5.96:1 against the dark highlighted row, 3.70:1 in light); it is inset (negative `outline-offset`) so it follows the row's radius and survives the menu's overflow clip at the scrolled top/bottom edge. Radix moves real DOM focus onto the active row during arrow/typeahead, so the ring paints during keyboard traversal; `:focus-visible` is browser-driven and may also match after a pointer interaction that programmatically focuses a row — that behavior is accepted (protoContent#620), with no JS modality tracking added to suppress it. The existing `[data-highlighted]` hover fill is retained unchanged; disabled/destructive behavior, Radix keyboard ownership, all public props/exports and emitted HTML are unchanged. The generated `plugin-kit.css` is regenerated to match.

## 0.68.1

### Patch Changes

- a534312: Fill the Conversation jump-to-latest control with the accent color. `.pl-convo__jump` now takes a solid `--pl-color-accent` fill and `--pl-color-fg-on-accent` glyph (accent-hover on hover), swaps its literal box-shadow for `--pl-shadow-popover`, drops the muted grey border for a transparent one that holds the 32px box geometry, and carries an explicit `:focus-visible` ring matching the DS button (`--pl-border-width` solid `--pl-color-fg`, offset `--pl-space-0_5`). Geometry, position, circular shape, the `pl-convo__jump` class, the "Jump to latest" aria-label and scroll behavior are unchanged. Arrow-on-fill contrast clears WCAG 1.4.11 non-text 3:1 in dark and light at rest and hover. The bundled `@protolabsai/ui/dist/plugin-kit.css` is regenerated to match.

## 0.68.0

### Minor Changes

- fb89382: Add command palette filter and rank callbacks, display-only shortcut keycaps, public matchCommand, and source icons. Preserve selection by command identity through reranking and keep remote results unfiltered unless explicitly opted in.
- 178677b: Add a RadioCard action slot as a sibling of the selectable label inside the card border. Actions keep independent focus and activation, while cards without an action retain their existing markup.

### Patch Changes

- Updated dependencies [243fdcc]
- Updated dependencies [ed4c907]
  - @protolabsai/design@0.13.0

## 0.67.0

### Minor Changes

- e5a987c: Add `ConfirmChip` and `ConfirmChipRejected` to `@protolabsai/ui/ai` — an inline, non-modal confirm (Send / Dismiss / optional "Always allow") that attaches to proposed content (ADR 0118 S19: "the frame proposes; the user decides").

  The component owns the security invariants so no consumer can get them wrong: `role="alertdialog"` + `aria-modal="false"` with no portal, no focus trap, no autoFocus and no `.focus()` call (it never steals focus from a composer); a per-proposal trust reset keyed on `proposalKey`; and a one-shot latch that drops every confirm/dismiss/Escape after the first until `proposalKey` changes. Styled by new token-only `.pl-confirm-chip*` rules in `@protolabsai/ui-css/styles/ai.css`, with a `warning` tone.

- 3f5ff78: Add `@protolabsai/ui-css/styles/embed.css` — zero-specificity themed defaults for the UNSTYLED elements inside a sandboxed frame (html/body, input/select/textarea + :focus-visible, button + :hover, a, table/th/td), ported from the protoAgent artifact shell's `DEFAULTS`. Every selector is wrapped in `:where()` so any author rule in the frame outscores it, and every value is a `--pl-*` token (no literal colours), so the frame's live `--pl-*` snapshot from `@protolabsai/design/embed` drives the whole look in either theme. It also sets `:where(:root){color-scheme:light dark}`, which a `[data-theme]` force or the snapshot's own `color-scheme` overrides.

  It is OPT-IN — `styles.css` deliberately does NOT `@import` it, so its element defaults never leak into a host app that only wants the `.pl-*` classes. Consumers embed it on purpose via `@protolabsai/ui-css/styles/embed.css` (the existing `./styles/*` export). Paired with a new `Foundations/Embedded frames` Storybook story that renders plain markup in a sandboxed `srcdoc` iframe themed by `themeTokenSnapshot` + `snapshotToCss` + embed.css, beside the same form built with DS classes.

- 7f95d12: Add `InlineFrameCard` (+ `InlineFrameCardState`) to `@protolabsai/ui/ai` — a live embedded frame hosted inline in a transcript, the shared surface behind protoAgent's ArtifactRefChip and FrameComponentHost (ADR 0118 D2/D5). It folds the former streaming/BuildingCard placeholder in as a `state` (#574) so the build hands over to the live frame in the same box.

  Its central invariant is **no layout jump**: `live`, `loading`, `building` and `resume` share one root `<section>` and one body box held at the same height, so switching states never resizes the outer box. `loading` overlays the mounted frame with a Skeleton; `building` shows a Skeleton plus a status line in an `aria-live="polite"` region (and a determinate Progress when `progress` is set); `resume` makes the whole body one keyboard-reachable button. `superseded` and `unavailable` are compact inline chips instead of the card. It reuses the DS `Skeleton`, `Progress` and `Button` rather than inventing chrome, and is styled by new token-only `.pl-frame-card*` / `.pl-frame-chip*` rules in `@protolabsai/ui-css/styles/ai.css`.

- e959b5b: Message: add an `origin` slot — a "from ‹source›" provenance line for a message sent on the user's behalf (ADR 0118 D4, #575). It renders as its own block line above the message content (never inline, so the label can't run into the text). Pass `origin={{ label, icon?, onClick? }}`: with `onClick` it renders a `<button>` (e.g. jump to the frame that proposed the message), otherwise a non-interactive `<div>`; the icon is decorative. Works for every role; the user role is the main use.
- a9589d0: Add optional `caption`, `source` and `sourceLabel` props to `Table` in `@protolabsai/ui/data` (ADR 0118 S1). When either `caption` or `source` is set, the Table renders a single native `<caption class="pl-table__caption">` as its first child — the table's accessible name, with the provenance pinned under the data via `caption-side: bottom`. The caption text lands in `.pl-table__caption-title` and the source in `.pl-table__source` behind a visible "Source:" prefix (override with `sourceLabel`). There is no wrapper element, so when both props are absent the markup is byte-identical to before.

  Provenance now belongs to the DS Table rather than consumer CSS, so every table renders attribution the same way. Styled by new token-only `.pl-table__caption*` rules in `@protolabsai/ui-css/styles/data.css` (`--pl-font-size-xs` + `--pl-color-fg-muted` for the source, `--pl-color-fg` for the title), with a long source wrapping via `overflow-wrap: anywhere`.

### Patch Changes

- d1e59dd: Fix stale `var()` fallbacks in `@protolabsai/ui-css/styles/embed.css` (ds_drift / ADR 0118). These fallbacks only apply to a sandboxed frame with no host `--pl-*` snapshot, and were off the DS: the `border-radius` fallback on the input and button rules was `6px` (that's `--pl-radius-md`) where the DS base `--pl-radius` is `4px`, so both now fall back to `4px`.

  The `background` fallbacks on those same two rules keep `transparent` deliberately — a hardcoded colour would be wrong in one of the two themes, so a no-snapshot frame inherits the page ground instead — and carry a `ds-audit-ignore stale-fallback` comment to mark the keep. No selector or specificity change: every rule stays inside `:where()` at (0,0,0).

- Updated dependencies [aabf6d3]
- Updated dependencies [2af1a9d]
  - @protolabsai/design@0.12.0

## 0.66.1

## 0.66.0

### Patch Changes

- 20a3082: Move the DS's own primitives.css + forms.css literals onto the #525 radius scale and #547 spacing half-steps (value-preserving swaps only). `.pl-count` and the Switch track go from `border-radius: 999px` to `var(--pl-radius-pill)`; `.pl-tag` padding, `.pl-field__label` / `.pl-field__hint` gaps move to `var(--pl-space-1_5)` (6px); the Switch thumb + checkbox tick insets and `.pl-tag__remove`'s negative margin move to `var(--pl-space-0_5)` (2px, negative via `calc(-1 * …)`). Border widths, sizes, outlines and the ruled-out one-offs (5px, 9/11px input padding, the `calc(var(--pl-radius) - 2px)` inset radius) are untouched. `packages/ui/dist/plugin-kit.css` is regenerated so its bundled partials track the tokens (`@protolabsai/ui` moves with it via the `fixed` version group).
- 2876bdd: ui-css data + command-palette: swap radius/spacing literals onto the #525 radius and #547 half-step tokens (value-preserving). `data.css`: the progress track pill (`999px` → `var(--pl-radius-pill)`) and the alert dismiss/title-gap spacing (`2px` → `var(--pl-space-0_5)`, negative margins via `calc(-1 * …)`). `command-palette.css`: the `.pl-cmdk__kbd` corner (`4px` → `var(--pl-radius)`), the source/chip key-hint pill (`999px` → `var(--pl-radius-pill)`), and the hint gap + chip padding (`6px` → `var(--pl-space-1_5)`). Every swap is byte-equal to the token value; `dist/plugin-kit.css` is regenerated to match.
- c6ec20e: Move the AI/chat + ThemePanel literals onto the #525 radius scale and #547 spacing half-steps (value-preserving swaps; the only snaps are the sanctioned #525 radius snaps). In `ai.css` the system-message and suggestion pills go from `100px` to `var(--pl-radius-pill)`, the message-bubble corners and `.pl-prompt` move to `var(--pl-radius-lg)` (the bubble keeps its asymmetric shape: three corners `--pl-radius-lg`, one `--pl-radius`), the chip-thumb's `3px` snaps to `var(--pl-radius)`, and every exact `2/6/10px` gap/padding/margin becomes `var(--pl-space-0_5 | 1_5 | 2_5)` (with `4/8/12px` neighbours in the same declarations moving to `--pl-space-1 | 2 | 3`). In `theming.css` the two `2px` tile radii snap to `var(--pl-radius)` and the `2px`/`6px`/`3px 6px` paddings move to the half-steps. `theming.tsx`'s inline `gap: 6` becomes `"var(--pl-space-1_5)"`. Border widths, sizes, outlines, `0`, `50%` circles, `1px` hairlines and ruled-out one-offs (`14px`, `5px`, `3px`, `28px`) are untouched. `packages/ui/dist/plugin-kit.css` is regenerated so its bundled partials track the tokens (`@protolabsai/ui` moves with it via the `fixed` version group).
- e5311b0: ui-css navigation + app-shell: swap radius/spacing literals onto the #525 radius and #547 half-step tokens (value-preserving). `navigation.css`: tab/segmented/tabbar gaps and the tabs/sidenav `<select>`, segmented pill, board-column/board-card and mobile-list paddings move onto `var(--pl-space-0_5)` (2px), `var(--pl-space-1_5)` (6px) and `var(--pl-space-2_5)` (10px) — the co-moved 4/8/12px land on `--pl-space-1`/`-2`/`-3`; mixed rows keep their ruled-out 7px literal (`.pl-sidenav__item`, `.pl-tabbar__tab`) while their 10px/12px tokenize. `app-shell.css`: the two 2px `border-radius`es become `var(--pl-radius)`, and the rail/mobile-nav gaps, paddings and badge offsets move onto the half-steps. Border widths, sizes, box-shadow offsets, the `calc(var(--pl-radius) + 3px)` segmented offset, and the ruled-out one-offs (3/5/7/9/14px) are untouched. `packages/ui/dist/plugin-kit.css` is regenerated so its bundled partials track the tokens (`@protolabsai/ui` moves with it via the `fixed` version group).
- 33992a7: markdown / menu / tool-card / marketing partials: swap raw spacing literals onto the `--pl-space-*` scale (protoContent#547) — 2px → `--pl-space-0_5`, 6px → `--pl-space-1_5`, 10px → `--pl-space-2_5`, and any 8px in a touched declaration → `--pl-space-2`. Every swap is value-equal; the ruled-out values (1/3/5/7/9/14px), border widths, sizes and `50%` circles are untouched. No behavior change — spacing renders identically; the literals now reference the shared tokens.
- Updated dependencies [e840ba5]
- Updated dependencies [5835ac6]
  - @protolabsai/design@0.11.0

## 0.65.0

### Minor Changes

- f607d69: ui/CommandPalette: add `align` (`"top"` default | `"center"`) and `scrim` (default `true`) presentation options, plus `--pl-cmdk-list-max-height` / `--pl-cmdk-list-min-height` CSS hooks on the results list.

  `align="center"` vertically centers the panel and `scrim={false}` makes the overlay transparent — the frameless desktop-launcher shape — via first-class `.pl-cmdk-overlay--center` / `.pl-cmdk-overlay--no-scrim` classes ordered after the base overlay, so hosts no longer need `!important` to re-declare `.pl-cmdk-overlay` / `.pl-cmdk__panel`. The results list now caps and floors its height from the two CSS variables (unset → the DS defaults: `max-height: 340px`, no floor), so a host can keep the panel from jumping as the match count changes without forking `.pl-cmdk-commands__list`. Defaults are byte-for-byte identical to today; the new rules ship in `plugin-kit.css`, and a Storybook "Launcher" story demonstrates the presentation.

### Patch Changes

- a3c1ada: ui: add a `height` prop to `Dialog` — `"content"` (default, unchanged: sized to its content, capped by the shared max-height), `"tall"` (a fixed tall dialog, `min(90dvh, 1000px)`), and `"fill"` (grows the dialog to the viewport cap). For `"tall"`/`"fill"` the body becomes a flex column with `min-height: 0` that fills the leftover space and scrolls internally, so the head and footer stay pinned. Uses `dvh` with a `vh` fallback. Retires the `.pl-dialog` / `.pl-dialog__body` height + flex-body override hotspot in protoAgent (docviewer, MCP catalog browse, settings). The Dialog DOM is otherwise unchanged and the default is byte-for-byte identical to today. Tokens only; the new `.pl-dialog--tall` / `.pl-dialog--fill` / `.pl-dialog__body--fill` rules ship in `plugin-kit.css`.
- 218cc1b: ui: add a `--pl-toast-offset-top` custom-property hook to the toast stack. Top-anchored stacks (`top-right`/`top-left`/`top-center`) now add this variable (default `0`) and the top safe-area inset to the DS top inset, so a host with a fixed header (e.g. protoAgent's 52px mobile app bar) can push toasts clear of it by setting the variable — no more overriding `.pl-toast-stack[data-position="top-right"]`. Unset, both extra terms are `0px`, so the stack computes to today's `--pl-space-4` inset and rendering is byte-for-byte unchanged; bottom-anchored stacks are untouched. Tokens/CSS only; the new rules ship in `plugin-kit.css`, and a Storybook story demonstrates the offset.

## 0.64.0

### Patch Changes

- 6a97995: ui: add `Chip` — an inline reference chip (icon · label · meta, plus an optional note in `block` mode). A Chip points at an object; activating it opens or navigates that object. The rendered element follows behaviour: `onClick` → `<button type="button">`, `href` → `<a>`, neither → an inert `<span>`. Discriminated-union props reject illegal combinations (`onClick`+`href`, `note` without `block`, `tone` without `status`). Interactive chips read as clickable at rest and take Button's focus ring; toned chips keep their border through hover and carry a visible status word. Replaces the hand-rolled `ArtifactRefChip` / `CodeRefChip` / `ScheduledChip` copies in protoAgent. Tokens only; `.pl-chip` ships in `plugin-kit.css`.

## 0.63.0

### Patch Changes

- 1be447c: Dialog: add an opt-in `padding` prop (`"default" | "roomy" | "none"`).

  `<Dialog>` gains a `padding` prop controlling the body padding without shifting the app-wide default. `"roomy"` adds `.pl-dialog__body--roomy` (24px / `--pl-space-6`) for airier content dialogs; `"none"` adds `.pl-dialog__body--flush` (0) for edge-to-edge bodies; `"default"` (or omitting the prop) leaves the markup and CSS exactly as before (`--pl-space-4`). New token-only `.pl-dialog__body--roomy` / `.pl-dialog__body--flush` rules land in `overlays.css` and the regenerated `plugin-kit.css`.

- 62183b5: Input: add an optional `onClear` clear affordance on the `.pl-input-affix` contract.

  `Input` gains `onClear?: () => void` and `clearLabel?: string` (default "Clear"). When `onClear` is set, a trailing `type="button"` clear control (`.pl-input-affix__btn`) renders inside the field's right padding with a DS-owned inline X glyph — no icon-package dependency, so it works in plugin iframes. It composes with `icon` (both `.pl-input--with-icon` and `.pl-input--with-trailing` apply), never submits an enclosing form, and follows the input's `disabled` state. Bare and icon-only `Input` output is unchanged.

  The shared trailing-button styling now guarantees a ≥24×24 target (WCAG 2.5.8), dims when disabled, and uses `var(--pl-color-focus)` for its focus-visible ring (previously `var(--pl-color-border-strong)`).

- 11ba791: Menu: add long-menu + `className` Storybook stories and CSS/class regression tests.

  Adds a "Long menu" story (42 items in a constrained frame) that demonstrates the `.pl-menu` height cap scrolling with arrow-key focus still reaching every item, and a `className` story showing the per-instance merge hook. Locks the behavior with tests: `ui-css/styles/menu.test.mjs` asserts the base `.pl-menu` keeps `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)`, `overflow-y: auto` and `overscroll-behavior: contain` in both `menu.css` and the generated `plugin-kit.css`, and `ui/src/__tests__/menu-class.test.mjs` locks the top-level content class list to `cx("pl-menu", className)` so `pl-menu` is never dropped. Tests-only; no runtime or CSS behavior change.

- 91a8aae: Menu: cap the base `.pl-menu` height and accept a `className`.

  `.pl-menu` now sets `max-height: var(--radix-dropdown-menu-content-available-height, 60vh)` with `overflow-y: auto` and `overscroll-behavior: contain`, so a long menu scrolls inside the collision-aware space Radix measures instead of running off the viewport. DropSelect's existing `.pl-menu.pl-dropselect__menu` rule still wins on width. `<Menu>` gains an optional `className` that merges onto the top-level content alongside `pl-menu` (submenus are unchanged); omitting it leaves the class list and all Radix keyboard/focus/collision behavior exactly as before.

- 51c56ef: Add a `"./package.json"` entry to the `exports` map so `require('@protolabsai/ui-css/package.json')` and `require('@protolabsai/vitepress-theme/package.json')` resolve. The exhaustive `exports` maps previously omitted it, making the manifest unreachable (`ERR_PACKAGE_PATH_NOT_EXPORTED`) — tooling that reads a dependency's own `package.json` now works.
- 4e8ea40: Tabs: add an opt-in `attached` prop that fuses the strip onto the panel below it.

  `<Tabs attached>` adds `.pl-tabs--attached` to its root — the standard tabbed-surface layout (an AppShell tabbed column). The strip becomes a top-radiused `bg-raised` card bordered on every side but the bottom (`padding: var(--pl-space-2) var(--pl-space-3) 0`, `border-radius: var(--pl-radius) var(--pl-radius) 0 0`), and its immediate next sibling (the panel) loses its own top border and top radii via `.pl-tabs--attached + *`, so the two read as one continuous surface. When `responsive`, the class lands on the `.pl-tabs-wrap` root (the element adjacent to the panel) instead of the inner strip. New token-only rules land in `navigation.css` and the regenerated `plugin-kit.css`; omitting the prop leaves the markup and CSS exactly as before.

- Updated dependencies [5de1c3f]
  - @protolabsai/design@0.10.1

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
