# Design-token vocabulary audit (`ds_tokens`)

**Scope.** The live design-token vocabulary defined in
[`packages/design-system/src/tokens.js`](../../packages/design-system/src/tokens.js)
— "THE single source of truth" (`tokens.js:2`) — flattened by
[`scripts/build.mjs`](../../packages/design-system/scripts/build.mjs) into the
`--pl-*` CSS custom properties in `dist/tokens.css`, the `dist/tokens.json`
consumed by the [Tailwind preset](../../packages/design-system/tailwind/preset.cjs),
and every downstream consumer in `apps/*`, `packages/ui`, and
`packages/vitepress-theme`.

**Method.** The build's own `flatten()` + `kebab()` logic (`build.mjs:25-34`)
emits **89** `--pl-*` variables from `tokens` (plus the light overrides) — the
original 67, the 7-step `--pl-font-size-*` type scale (`3xs`..`xl` = 10..18px)
added in #527 plus the opt-in `display` readout step (28px, #534), the 4-step radius scale `--pl-radius-{md,lg,xl,pill}`
(6/8/12/999px, base `--pl-radius` unchanged) added in #525 (see the "Not orphaned"
note under §A), the 3 space half-steps `--pl-space-{0_5,1_5,2_5}`
(2/6/10px) added in #547, and the 3 video-bookend motion tokens
`--pl-motion-{duration-shot,duration-bumper-fade,ease-video}` (600/300ms + a
`linear()` easing) added in #606 slice 1 as additive foundation. Those three
have no hand-written consumer yet **by design** — the renderer lands in a later
slice — so they are intentionally-pending foundation, not catalogued as §A
accumulated-cruft orphans. The text-tone warning `--pl-color-status-warning-fg`
(#696 slice 1) is likewise pending foundation: its ui-css consumers move onto it
in slice 2. The 3 measure (width) tokens `--pl-measure-{narrow,base,wide}`
(288/480/720px) added in #706 are also pending foundation: slice 2 adds their
first consumer. That set
was enumerated and cross-referenced against every `--pl-*` and raw-literal
occurrence in **hand-written** source (`apps`, `packages/ui/src`,
`packages/ui-css/styles`, `packages/vitepress-theme`, `docs`); generated `dist/` output is excluded because
a token referenced only there has no real consumer. "Live consumer" means
component code, a shipped stylesheet, the Tailwind preset, or theme CSS — **not**
the design-system's own Storybook swatch catalog
([`Foundations.stories.tsx`](../../packages/ui/src/Foundations.stories.tsx)),
which references tokens purely to display them. The audit's invariants are locked
in by
[`packages/design-system/src/token-audit.test.mjs`](../../packages/design-system/src/token-audit.test.mjs)
so the counts and orphan set below can't silently rot.

**Naming convention (the yardstick).** Per `tokens.js:1-21` and
[`docs/reference/visual-identity.md`](../reference/visual-identity.md):

- Tokens are authored as nested camelCase JS objects; the build kebab-cases each
  path segment and joins with `-` under the `--pl` prefix (`build.mjs:25,29`),
  e.g. `color.brand.lavenderLight` → `--pl-color-brand-lavender-light`.
- The `--pl-*` namespace is **reserved for generated tokens only**. Components key
  off *semantic* tokens, never literal colors, "so a swap restyles everything for
  free."
- "Nothing downstream (CSS vars, Tailwind preset, docs) is hand-maintained — it
  all derives from these objects, so the spec and the shipped values can't drift
  apart again" (`tokens.js:4-7`). This anti-drift guarantee is what every finding
  below is measured against.

**Severity key.**

| Severity | Meaning |
| --- | --- |
| **High** | Ships wrong/off-brand pixels, or breaks the single-source guarantee such that drift compounds. |
| **Medium** | Erodes the system (namespace / shape drift, or a preset gap that pushes consumers to raw values); renders correctly today but misleads consumers and tooling. |
| **Low** | Cosmetic, catalog-only, or documentation nit. |

---

## A. Orphaned-token catalog (defined, no live consumer)

Every emitted `--pl-*` var is referenced *somewhere*, so there are no fully-dead
CSS variables. But four are orphaned at the level that matters — **no
hand-written consumer** uses them; they appear only in generated `dist/` output
or in the Storybook swatch catalog.

| Token (def) | Emitted var | Live consumers | Severity | Evidence & notes |
| --- | --- | --- | --- | --- |
| `color.brand.lavenderDeep` — `tokens.js:31` | `--pl-color-brand-lavender-deep` | none (catalog only) | **Medium** | Only reference is the swatch list at `Foundations.stories.tsx:10`. Its sibling `indigoDeep` has 4 real consumers (`vitepress-theme/theme/brand.css:96,120,125`). The comment calls it the "deep step — light grounds / white-label," but light mode grounds on **indigo**-deep, not lavender-deep (`tokens.js:143-145`), so the intended consumer never materialized. |
| `gradient.brandLight` — `tokens.js:87` | `--pl-gradient-brand-light` | none | **Medium** | The emitted **var** has zero references. Its **value** is reused internally — `light.gradient.brand = tokens.gradient.brandLight` (`tokens.js:170`) — so light mode overrides `--pl-gradient-brand`, and `--pl-gradient-brand-light` ships as a permanently-unreferenced duplicate. See §B for the shape problem underneath this. |
| `motion.theme` — `tokens.js:112` | `--pl-motion-theme` | none | **Low** | The `400ms` "theme switch" duration. Mapped to a Tailwind `duration-theme` utility (`preset.cjs:57`), but that utility has zero usages and no stylesheet reads the raw var. `motion.fast` / `base` / `loading` / `status` are all consumed (`packages/ui-css/styles/*.css`); `theme` is the odd one out. |
| `space.12` — `tokens.js:107` | `--pl-space-12` | none (catalog only) | **Low** | The `48px` step. Referenced only dynamically in the Geometry catalog (`Foundations.stories.tsx:72-74`). No component or stylesheet uses `var(--pl-space-12)`, and the `spacing: tokens.space` merge (`preset.cjs:47`) exposes a `*-12` utility that is likewise unused. `space.5` (20px), by contrast, is live (`ui-css/styles/command-palette.css:155,247`, `ui-css/styles/splash.css:65`). |

> **Not orphaned (checked):** `color.brand.indigoDeep`, `color.brand.indigoBright`,
> every `bg*` / `fg*` surface, `shadow.glow` (via the `--pl-gradient-brand` /
> glow path documented in `vitepress-theme/CHANGELOG.md:85`), and all
> `motion.*` except `theme`. Also **the 8 `--pl-font-size-*` steps (including display)**
> (`3xs`..`xl`, #527, plus `display`, #534): the Tailwind preset (#529) maps them to `text-*`
> utilities, which is a live consumer by this doc's definition, so the scale is
> live in addition to the Storybook Foundations catalog (#530) — and the catalog
> alone would *not* count. `size.base` re-uses the anchor
> (`--pl-font-size-base` == `--pl-font-base-size` == `14px`), adding a scale
> alias rather than a new value. Locked in `token-audit.test.mjs` §C.
>
> Also **the 4 radius-scale steps** (`--pl-radius-{md,lg,xl,pill}`, #525): the
> Tailwind preset maps them to `rounded-md`/`-lg`/`-xl`/`-full` beside the
> `DEFAULT` (`preset.cjs`), a live consumer by this doc's definition. The base
> `--pl-radius` (4px) is unchanged; the steps add softer corners for cards,
> overlays and pills without re-valuing the base. Migrating DS CSS literals onto
> the scale lands separately (#525 card 3/3).

---

## B. Naming / shape-inconsistency report (drift from the convention)

| # | Finding | Severity | Evidence |
| --- | --- | --- | --- |
| B1 | **The `border` token is renamed in the Tailwind surface.** `color.border` / `color.borderStrong` emit `--pl-color-border` / `--pl-color-border-strong`, but the preset aliases them as `brand-border` / `brand-border-strong` (`preset.cjs:30-31`) to dodge Tailwind's built-in `border` color. So the same token is `--pl-color-border` in CSS but `border-brand-border` in Tailwind — two generated surfaces, two names. Consumers can't guess the utility from the var. | **Medium** | `preset.cjs:30-31` vs `tokens.js:49-50` |
| B2 | **`gradient.brandLight` is a mode-variant masquerading as a peer.** Every other light-mode value lives in the `light` object (`tokens.js:127-172`); `brandLight` is the *one* light-mode value authored in the default `tokens` tree, as a sibling of `gradient.brand`. That mis-placement is exactly what forces the `light.gradient.brand = tokens.gradient.brandLight` back-reference (`tokens.js:170`) and orphans the emitted var (§A). It should live under `light.gradient.brand` directly. | **Medium** | `tokens.js:80-88,170` |
| B3 | **The space scale is a non-contiguous numeric ladder** — `1,2,3,4,5,6,8,12` (`tokens.js:107`), i.e. missing `7,9,10,11`. Numeric keys are legitimate for a spacing scale, but the jump from `space.8` (32px) to `space.12` (48px) has no `space.10` (40px) rung, and the numeric namespace is the only non-camelCase-semantic vocabulary in the system. | **Low** | `tokens.js:107` |
| B4 | ~~**The docs catalog drifts from the token set.**~~ **Resolved (#565):** the Geometry story now lists the full spacing scale from the token set — including `space.5` and the #547 half-steps (`0_5`, `1_5`, `2_5`) — and the radius scale (#525). Original finding kept below for the record. The Geometry story enumerates `["1","2","3","4","6","8","12"]` (`Foundations.stories.tsx:72`) — it silently omits `space.5`, which is a *live* token (`ui-css/styles/command-palette.css:155`). A hand-maintained list of tokens is precisely the drift `tokens.js:4-7` promises to prevent; the catalog should derive from the token object. | **Low** | `Foundations.stories.tsx:72` vs `tokens.js:107` |

---

## C. Missing-semantic-mapping gaps (raw values that should be tokenized)

| # | Finding | Severity | Evidence |
| --- | --- | --- | --- |
| C1 | **OG images hard-code the *legacy* brand gradient.** The Open Graph renderers ship `linear-gradient(135deg, #a78bfa 0%, …)` as the headline/tag fill — but `#a78bfa` is the **pre-lavender violet** that `docs/how-to/build-a-plugin-view.md:101` explicitly forbids ("never `#a78bfa`/`#9b87f2` literals"). The current brand lead is `#9b87f2` (`tokens.js:29,86`). Satori/`@vercel/og` renders these server-side with no access to `--pl-*` CSS vars, so they hard-code — and hard-code the *stale* value. This is the single-source guarantee failing at exactly the boundary the CSS layer can't reach: the marketing OG cards are off-brand and can't follow theme/white-label. | **High** | `apps/payload/src/app/(frontend)/opengraph-image.tsx:81`; `apps/payload/src/app/(frontend)/_lib/og-card.tsx:71` |
| C2 | **The preset maps only a subset of color tokens to utilities.** `preset.cjs:18-36` exposes `brand*`, `bg`, `bg-raised`, `fg`, `fg-muted`, borders, and status — but **not** `bg-subtle` / `bg-hover` / `bg-inset` / `overlay`, `fg-subtle` / `fg-on-accent`, `accent` / `accent-hover` / `accent-fg` / `focus`, or any `chart.*`. A consumer reaching for `text-accent` or `bg-bg-subtle` finds no utility and falls back to raw `var(--pl-…)` or a literal — the tokens exist but aren't reachable through the ergonomic surface. | **Medium** | `preset.cjs:18-36` vs `tokens.js:37-78` |
| C3 | **Redundant literal fallbacks re-encode token values inline.** `apps/cockpit/src/index.css:35` writes `var(--pl-color-brand-lavender, #9b87f2)` — the fallback duplicates the token value, so a future brand shift updates the var but leaves the stale literal as the fallback. The value is *currently* correct, unlike C1, so this is only a hygiene nit — but it's the same class of drift. | **Low** | `apps/cockpit/src/index.css:35` |

---

## D. Follow-up feature list (board-ready)

At least one actionable feature per high-severity finding; medium/low items
bundled where they share a fix.

1. **`ds_tokens_og_gradient` — Tokenize the OG-image brand gradient (fixes C1, High).**
   Export a plain-JS `brandGradientCss` (and the raw brand hex stops) from
   `@protolabsai/design/tokens` derived from `tokens.gradient.brand`, and consume
   it in `opengraph-image.tsx:81` and `og-card.tsx:71` so the server-rendered
   cards use the canonical lavender lead instead of legacy `#a78bfa`. Add a guard
   test in `apps/payload` that fails on any raw brand hex literal in the OG
   renderers.

2. **`ds_tokens_prune_orphans` — Retire or re-home the orphaned vars (fixes §A + B2, Medium).**
   Move `gradient.brandLight` under `light.gradient.brand` (drops the
   `tokens.js:170` back-reference and the dead `--pl-gradient-brand-light` var),
   and either delete `color.brand.lavenderDeep` or wire it to its intended
   light-ground/white-label consumer. Update the audit test's expected var count.

3. **`ds_tokens_preset_coverage` — Close the Tailwind preset gaps (fixes C2 + B1, Medium).**
   Extend `preset.cjs` to map the remaining semantic colors (`accent*`, `focus`,
   `bg-subtle/hover/inset`, `overlay`, `fg-subtle/on-accent`, `chart.*`) and
   document the deliberate `brand-border` alias so the CSS-var ↔ utility-name gap
   is intentional and discoverable, not surprising.

4. **`ds_tokens_derive_catalog` — Generate the Storybook Foundations catalog from the token object (fixes B4 + `space.12`/`motion.theme` visibility, Low).**
   Replace the hand-typed `COLORS` / space arrays in `Foundations.stories.tsx`
   with lists derived from `tokens` so the catalog can't omit live tokens
   (`space.5`) or hide orphans (`space.12`, `motion.theme`).

5. **`ds_tokens_lint_literals` — Lint raw brand literals in consumer code (fixes C3, Low).**
   A repo lint rule flagging raw brand hex (`#9b87f2`, `#b8a6f5`, `#a78bfa`, …)
   outside `packages/design-system`, with an allowlist for OG/Satori surfaces
   that consume the exported JS constant from feature 1.
