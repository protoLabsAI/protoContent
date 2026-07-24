# proto2 theme system — evaluation against `@protolabsai/design`

An adopt / adapt / reject review of three ideas from proto2's token and theming system, measured against what `@protolabsai/design` + `@protolabsai/ui` already ship. Written 2026-07-23.

## Recommendations at a glance

| # | proto2 idea | Verdict | One-line rationale |
|---|---|---|---|
| 1 | LCH color space for perceptual scales + WCAG contrast | **Reject** | We already use OKLCH, LCH's successor, where uniformity matters; migrating backward to LCH adds churn and reintroduces CIELAB's hue-shift defects. |
| 2 | Runtime CSS-variable theming without re-render | **Reject** (nothing to port) | The exact mechanism already ships here — `data-theme` switching plus live `style.setProperty` overrides with presets and persistence. proto2 validates the approach; its implementation offers nothing ours lacks. |
| 3 | Token categories (`border`/`color`/`shadow`/`spacing`/`typography`) + semantic layer (ComponentColors, InteractionStates, Effects) | **Adapt** | Keep the semantic-layer principle (already present as nested keys in one file); decline the directory split and the per-component color tier, which would break the white-label contract. |

One follow-up falls out of the analysis regardless of verdicts: extend the token test suite from chart colors to status colors, and add contrast assertions in the spirit of proto2's color-science tests. See [Follow-up](#follow-up-what-to-take-even-though-the-verdicts-say-no).

## Evidence base and provenance

**proto2** lives at `github.com/protoLabsAI/proto2`. The repository is private and returns 404 to unauthenticated fetches, and no local checkout exists on the machines this evaluation ran on (searched the dev tree and Spotlight for the repo, its `STATUS.md`, and its `ComponentColors` / `InteractionStates` type names). proto2 claims in this document therefore come from two secondary sources, marked inline:

- **[PRD]** — the protoMaker design-platform PRD (`protomaker` repo, `docs/internal/prd-design-system-platform-starter.md`, 2026-03-15), which audited proto2's assets before deciding what to carry forward. It is the most detailed independent record of proto2's token system.
- **[STATUS]** — proto2's `STATUS.md` as summarized in the evaluation brief for this document: LCH for perceptually uniform scales and WCAG-compliant contrast; real-time theme updates via CSS custom properties without re-rendering; tokens organized into `border`, `color`, `shadow`, `spacing`, `typography` directories with a semantic layer of ComponentColors, InteractionStates, and Effects.

Two provenance caveats. First, `STATUS.md` is self-reported by a codebase the PRD records as having shipped with **301 TypeScript errors and no tests** — with one exception: the color-science package, which had **58/58 tests passing** [PRD §3]. STATUS claims outside the color library should be read as intent, not verified behavior. Second, the PRD's own verdict on proto2 frames this whole evaluation:

> "Proto2 explored this space but shipped with 301 TypeScript errors, no tests, CopilotKit coupling, and OpenAI lock-in. The core innovations (XCL for 80-96% token reduction, LCH color science, component registry) are worth carrying forward with proper engineering." [PRD §1.1]

**Current system** evidence is all on disk and cited by path:

- [`packages/design-system/src/tokens.js`](../../packages/design-system/src/tokens.js) — the single source of truth (175 lines: dark defaults + light overrides)
- [`packages/design-system/scripts/build.mjs`](../../packages/design-system/scripts/build.mjs) — generates `dist/tokens.css` (`--pl-*` custom properties) and `dist/tokens.json`
- [`packages/design-system/src/tokens.test.mjs`](../../packages/design-system/src/tokens.test.mjs) — `node:test` assertions on token values
- [`packages/ui/src/theming.tsx`](../../packages/ui/src/theming.tsx) — runtime theming: mode switching, live overrides, presets, persistence
- [`packages/ui/src/styles/primitives.css`](../../packages/ui/src/styles/primitives.css) and [`markdown.test.mjs`](../../packages/ui/src/styles/markdown.test.mjs) — token consumption and its enforcement
- [`docs/reference/visual-identity.md`](../reference/visual-identity.md) — the rules layer ("the package governs the exact values")

---

## 1. LCH color space

### What proto2 does

proto2's color library (`packages/utils/src/tokens/` [PRD §3]) generates 11-step scales (50–950) from any base color in **LCH** — CIE LCh(ab) — plus color harmonies (complementary, triadic, analogous, split-complementary, tetradic) and WCAG contrast tooling: ratio calculation for every pair, AA/AAA ratings, and auto-suggested accessible alternatives when contrast fails [PRD Appendix C]. This was the one well-engineered corner of proto2 — 58/58 tests passing [PRD §3].

### What the current system does

`@protolabsai/design` is a hybrid, and deliberately so:

- **Hand-picked hex** for brand marks, surfaces, text, and lines — `lavender: "#9b87f2"`, `bg: "#0a0a0c"`, `fg: "#ededed"` (`tokens.js:26-55`). These are locked values: "Locked 2026-05-29 … where the spec and the shipped site disagreed, the shipped site won" (`packages/design-system/README.md` §Locked values).
- **OKLCH** everywhere colors are reasoned about as a family: the four status colors (`success: "oklch(0.72 0.13 145)"`, `tokens.js:57-62`), all eight chart series plus their light-mode counterparts (`tokens.js:67-78`, `127-168`), and derived tints at the component level — badge borders use `color-mix(in oklch, var(--pl-color-status-success) 35%, transparent)` (`primitives.css:71-89`), a perceptually uniform blend.
- **Contrast designed into the values, not checked at runtime.** The brand anchors each carry a light/base/deep step, and "the deep steps (`#5b3fc9`, `#4f46e5`) clear AA on white" (`visual-identity.md` §Theming). Light-mode status colors drop in lightness for white grounds (`tokens.js:150-155`).
- **Value discipline enforced by tests**, the same job proto2 gave its color library: `tokens.test.mjs` asserts every dark chart series parses as OKLCH with `L >= 0.65` and `C <= 0.16`, every light series sits in `0.42 <= L <= 0.60`, and no two series hues sit within 20° of each other (`tokens.test.mjs:42-57`, `93-112`, `132-149`).

### Comparison

| Dimension | proto2 (LCH) | Current (OKLCH + hex) |
|---|---|---|
| Perceptual uniformity | LCH — uniform vs sRGB/HSL, but inherits CIELAB's hue non-linearity (the blue-range purple shift when varying L or C) | OKLCH — Oklab-based, corrects exactly those hue shifts; the reason CSS Color 4 and the W3C DTCG format center on it |
| Scale generation | Programmatic 11-step scales from any base color | No generated scales; a small hand-tuned semantic set (5 surfaces, 3 text tiers, 4 status, 8 chart) |
| WCAG tooling | Runtime ratio calc, AA/AAA rating, auto-suggestions | Contrast decisions baked into locked values; enforced by build-time tests (partially — see follow-up) |
| Organizational precedent | — | The protoMaker PRD already ruled: "**Oklch** … Perceptually uniform, W3C DTCG native support" [PRD §2, Key Technology Decisions], and protoMaker's ported theme engine (`apps/ui/src/lib/theme/`) generates 11-step scales and WCAG checks **in OKLCH**, not LCH |

Migrating the current tokens *to* LCH would be movement in the wrong direction: OKLCH supersedes LCH on precisely the axis proto2 chose LCH for. Converting the remaining hex tokens to OKLCH notation is also not worth doing wholesale — the values are locked, hex-vs-OKLCH notation renders identically, and the white-label contract (`visual-identity.md` §Theming) has consumers overriding `--pl-color-*` in whatever notation they hold their brand colors in. Where OKLCH earns its keep — families of colors that must stay mutually consistent (status, charts) and derived tints (`color-mix(in oklch, …)`) — it is already in use.

If generated scales or programmatic contrast checking are ever needed (say, for white-label onboarding tooling), the port source should be protoMaker's OKLCH-native theme engine — the org's already-modernized descendant of proto2's color science — not proto2's LCH original.

### Verdict: **Reject**

Migrating to LCH would complicate the system and regress its color science. The goal LCH was meant to serve — perceptually uniform, contrast-safe color families — is already met with OKLCH where it matters, and with locked, AA-verified hex values where hand-tuning matters more than math. The one piece of proto2's color work worth taking is its *testing discipline*, addressed in the [follow-up](#follow-up-what-to-take-even-though-the-verdicts-say-no).

---

## 2. Runtime CSS-variable theming

### What proto2 does

Real-time theme updates via CSS custom properties, without re-rendering component trees [STATUS]. The mechanism: components read `var(--token)`; the theme engine rewrites the property values on a root element; the browser repaints without any framework render pass.

### What the current system does

The identical mechanism, shipped and layered:

1. **Every component keys off `--pl-*` variables, never literals.** `.pl-btn` is styled entirely via `var(--pl-color-fg)`, `var(--pl-border-width)`, `var(--pl-radius)`, `var(--pl-motion-fast)` (`primitives.css:3-21`). This is not convention but a tested invariant: `markdown.test.mjs` fails CI if the markdown CSS stops referencing `--pl-color-*` variables or hardcodes a hex color (`markdown.test.mjs:49-62`).
2. **Mode switching is one attribute write.** The generated `tokens.css` emits dark defaults on `:root`, light values under `@media (prefers-color-scheme: light)`, and explicit `:root[data-theme="light"|"dark"]` forces that beat the media query on specificity (`build.mjs:51-76`). Runtime switching is `root().setAttribute("data-theme", mode)` (`theming.tsx:290`).
3. **Arbitrary live overrides are one property write.** `applyOverrides` walks a `Record<string, string>` and calls `document.documentElement.style.setProperty(cssVar, value)` per entry (`theming.tsx:291-293`). Dragging a picker in `ThemePanel` "repaints the document in real time" (`theming.tsx:313-315`) — no consumer re-renders, because no consumer holds theme state; only the panel's own controls are React-stateful.
4. **On top of the mechanism, features proto2's STATUS does not claim:** eleven built-in presets (`BUILTIN_PRESETS`, `theming.tsx:123-284`), user-defined presets, `localStorage` persistence with a boot-time `applyStoredTheme()` so a saved theme survives reloads without a flash (`theming.tsx:304-311`), format-preserving color editing (a pick is written back in the token's own notation — hex/rgb/hsl/oklch/oklab — with alpha kept, via culori; `theming.tsx:58-110`), and export as `:root { … }` CSS or JSON. The token registry is derived from `@protolabsai/design`'s `tokens.json` with the same flatten/kebab logic as the build, "so the var names we write match the ones the tokens.css emits" (`theming.tsx:7-9`).

### Comparison

| Capability | proto2 [STATUS] | Current system |
|---|---|---|
| CSS-var repaint without re-render | Claimed | Shipped (`theming.tsx:289-293`) |
| OS-preference + explicit force | — | Shipped (`build.mjs` theme emission) |
| Preset system (built-in + user) | — | Shipped (`theming.tsx:123-284`) |
| Persistence across reloads | — | Shipped (`applyStoredTheme`, `theming.tsx:306-311`) |
| Token-notation round-trip on edit | — | Shipped (`theming.tsx:86-110`) |
| Enforced no-literal-colors invariant | — | Shipped (`markdown.test.mjs:49-62`) |
| Test coverage | None repo-wide [PRD §3] | `node:test` suites in both packages |

The evaluation question was whether the current system supports this fully, partially, or would benefit from proto2's approach. The answer is *fully*: the current implementation is a superset of the STATUS claim, and the claim itself is unverifiable beyond intent (no tests, 301 TS errors [PRD §1.1]). proto2 is best read here as independent validation that the architecture — semantic vars + root-level writes — is the right one.

### Verdict: **Reject** (the port; the principle is already ours)

Nothing to adopt and nothing to adapt: the capability proto2 describes already ships here in a more complete, tested form. Porting proto2 code would import risk without adding function.

---

## 3. Token category structure

### What proto2 does

Tokens split into five directories — `border/`, `color/`, `shadow/`, `spacing/`, `typography/` — with a semantic layer above them typed as **ComponentColors** (per-component color assignments), **InteractionStates** (state variants: hover/active/focus/disabled), and **Effects** [STATUS].

### What the current system does

One 175-line source file, `tokens.js`, holding a nested object whose top-level keys are the categories; `build.mjs` flattens the nesting into `--pl-*` variable names (`build.mjs:27-34`), so the file layout and the emitted taxonomy are independent decisions. The semantic layer is the *color* object's internal structure, documented as the contract components key off: "surfaces `--pl-color-bg` / `-raised` / `-subtle` / `-hover` / `-inset`…; text `--pl-color-fg` / `-muted` / `-subtle` / `-on-accent`; lines…; interactive…; status…" (`visual-identity.md` §Theming).

Mapping proto2's five categories onto the current tree:

| proto2 directory | Current equivalent | Where |
|---|---|---|
| `color/` | `tokens.color.*` — brand, surfaces, text, lines, interactive, status, chart | `tokens.js:24-79` |
| `border/` | `tokens.borderWidth`, `tokens.radius`, `color.border` / `color.borderStrong` | `tokens.js:49-50, 106, 108` |
| `shadow/` | `tokens.shadow.*` (glow, card, popover) | `tokens.js:89-97` |
| `spacing/` | `tokens.space` (4px grid, 8 steps) | `tokens.js:107` |
| `typography/` | `tokens.font.*` (families, base size, line heights, weights) | `tokens.js:98-105` |

And the semantic layer:

| proto2 semantic type | Current answer | Assessment |
|---|---|---|
| **ComponentColors** | Deliberately absent. Components consume the shared semantic set (`.pl-btn`, `.pl-badge`, `.pl-card` all read the same `--pl-color-*` vars; `primitives.css`), and a test forbids literal colors (`markdown.test.mjs:53-62`) | A per-component color tier would fracture the white-label contract — today "a consumer re-skins by overriding the `--pl-color-*` tokens … under their own scope" (`visual-identity.md` §White-label) and every component follows for free. With component-level tokens, a re-skin means auditing every component's token set. |
| **InteractionStates** | A lean, intentional subset: `accentHover`, `bgHover`, `focus` (`tokens.js:40, 53-55`); disabled is handled by opacity at the component layer (`.pl-btn:disabled { opacity: 0.5 }`, `primitives.css:37-40`) | A full default/hover/active/focus/disabled matrix per interactive token is the enterprise-scale pattern. At this system's size it multiplies the token surface several-fold for states the components already derive. |
| **Effects** | `gradient` (2), `shadow` (3), `motion` (8 values incl. easings) | Same concept, already first-class categories (`tokens.js:80-97, 109-118`). |

### Assessment

The two systems agree on the load-bearing idea: **a semantic layer that components key off, so a theme swap restyles everything without touching components.** They disagree on packaging.

- **Directory-per-category**: wrong trade at this scale. The single file is a stated design feature — "THE single source of truth. Edit here… so the spec and the shipped values can't drift apart again (which is exactly what bit us before this package existed)" (`tokens.js:2-7`). Five directories add import plumbing and five places to look, for a token set readable in one sitting. The flatten step already handles arbitrary nesting, so if the surface ever grows past single-file readability (multi-brand, dense component tokens), splitting the object across files changes nothing downstream — a threshold decision to revisit then, not now.
- **ComponentColors**: reject outright — it inverts the white-label economics that the current architecture is built around.
- **InteractionStates**: keep the lean subset; add state tokens only when a real component needs one that opacity or existing hover tokens can't express.
- **Worth taking**: proto2's *category vocabulary* as the organizing frame. It is already half-adopted — `ThemePanel` groups its controls as Brand / Accent / Surfaces / Text / Status / Borders / Shape (`theming.tsx:39-47`), and `visual-identity.md` names the same families. This document's mapping table above closes the loop; if the grouping ever needs to be machine-readable (docs generation, DTCG export), derive it from the existing nesting rather than restructuring the source.

### Verdict: **Adapt**

Adopt the principle (already in place: nested categories + a documented semantic layer), keep the single-file source of truth, and reject the two pieces that would actively hurt — the directory split (premature at this scale) and the ComponentColors tier (breaks white-label). Revisit file-splitting only if the token surface outgrows one readable file; the build pipeline already supports it without downstream change.

---

## Follow-up: what to take even though the verdicts say no

The one part of proto2 that was demonstrably well-engineered was its tested color science (58/58 [PRD §3]). The current suite applies that discipline to chart colors only — `tokens.test.mjs` has no assertions on the four **status** colors, and the values have drifted from the documented rule. `visual-identity.md` §Status says "Same hues across light/dark, lightness adjusted," but in `tokens.js` the light overrides shift hue: success 145→150, warning 75→92, info 230→255 (`tokens.js:57-62` vs `150-155`). The package wins by rule, so this is documentation drift — exactly the class of drift a test would have surfaced when the light pass was retuned.

Recommended (separate change, since it touches a publishable package and needs a changeset):

1. Extend `tokens.test.mjs` to status colors, mirroring the chart assertions: OKLCH-parseable, chroma ceiling ("low-chroma, never neon"), dark-ground luminance floor, light-ground luminance band.
2. Either assert dark/light hue proximity for status (encoding the documented rule, with a tolerance that accepts the deliberate warning retune) or update `visual-identity.md` to say hues may shift a few degrees between modes — one of the two must move.
3. Optionally add WCAG contrast assertions (fg-on-bg pairs, accent-on-white) — the proto2 idea, applied at build time where this system makes its contrast decisions, rather than at runtime where proto2 put it. protoMaker's `contrast-checker.ts` (OKLCH→sRGB→relative luminance) is a portable reference implementation.

## Summary

| Idea | Verdict | Action |
|---|---|---|
| LCH color space | **Reject** | None. Keep OKLCH for color families and derived tints; keep locked hex for brand anchors. Port from protoMaker's OKLCH engine, not proto2, if scale generation is ever needed. |
| Runtime CSS-var theming | **Reject** (already implemented) | None. Current system is a tested superset of the proto2 claim. |
| Token category structure | **Adapt** | Keep single-file source + semantic layer; decline directory split and ComponentColors; use the category vocabulary (already in `ThemePanel` groups) as the documentation frame. |
| Cross-cutting follow-up | — | Extend `tokens.test.mjs` to status colors; reconcile the status-hue rule between `visual-identity.md` and `tokens.js`; consider build-time WCAG assertions. |
