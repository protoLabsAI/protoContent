# Chart &amp; Graph Components — Scoping Proposal

**Status:** Proposed
**Date:** 2026-07-08
**Drafter:** @proto
**Reviewers:** @roxy, @vera
**Labels:** `proposal`, `design-system`

## Context

`@protolabsai/ui` currently has no chart or graph components. The `data` module (`packages/ui/src/data.tsx`) covers tables, status indicators, spinners, skeletons, progress bars, and alerts — but nothing for visualizing quantitative data. As the marketing hub, admin dashboard, and Lab leaderboard surfaces all require data visualization (time-series, distributions, comparisons, leaderboard rankings), adding a chart module eliminates ad-hoc chart implementations across `apps/payload/` and provides a single, theme-consistent surface.

This proposal defines the **scope** of the chart module: which components, which library, what the API surface looks like, how theming integrates, and how stories are organized.

## Component inventory

### Tier 1 — essential (MVP)

| Component | Description | visx primitive(s) |
|---|---|---|
| `LineChart` | Time-series line chart with optional dot markers | `@visx/xychart` (`LineSeries`, `AreaSeries`) |
| `BarChart` | Vertical bar chart (grouped and stacked) | `@visx/xychart` (`BarSeries`, `BarGroup`, `BarStack`) |
| `AreaChart` | Filled area chart for cumulative/time-series | `@visx/xychart` (`AreaSeries`) |
| `Chart` | Shared wrapper: axes, grid, tooltip, legend, responsive container | `@visx/xychart` (`XYChart`, `Tooltip`, `Legend`) |

### Tier 2 — high value

| Component | Description | visx primitive(s) |
|---|---|---|
| `PieChart` | Pie and donut chart | `@visx/shape` (`Pie`) + custom wrapper |
| `ScatterChart` | Scatter/bubble chart | `@visx/xychart` (`GlyphSeries`) |
| `Heatmap` | Matrix heatmap for density/correlation | `@visx/heatmap` (`HeatmapRect`) |
| `Sparkline` | Inline mini-chart (no axes, 32–48px height) | `@visx/xychart` (minimal) or custom SVG |

### Tier 3 — nice to have

| Component | Description |
|---|---|
| `RadarChart` | Multi-axis radar for benchmarking |
| `TreeMap` | Hierarchical area chart |
| `Gauge` | Single-value radial gauge |
| `Timeline` | Horizontal event timeline |

## Library recommendation: visx

### Why visx

- **Composable, not monolithic.** visx exposes low-level D3 primitives as React components. We assemble them into our API rather than fighting a thick abstraction layer.
- **Tree-shakeable.** Each `@visx/*` package imports independently. A `BarChart` doesn't pull in `@visx/network` or `@visx/geo`. Bundle impact is proportional to what we use.
- **Unstyled by default.** visx components ship with zero CSS. Every visual property is a prop. This aligns with `@protolabsai/ui`'s pattern: all styling via `--pl-*` design tokens, no opinionated defaults to override.
- **Same mental model as our primitives.** visx is to D3 what our `@protolabsai/ui` primitives are to raw HTML/CSS — a thin, composable layer that doesn't hide the underlying platform.
- **Active maintenance.** Airbnb Engineering maintains visx. 19k+ GitHub stars, regular releases, MIT license.
- **React 18/19 compatible.** No dependency conflicts with our current stack.

### Alternatives considered and rejected

| Library | Why rejected |
|---|---|
| **Recharts** | Thick abstraction. Styling via a custom `style` object rather than CSS/tokens. Hard to theme consistently without fighting the library. Large bundle. |
| **Nivo** | Excellent out-of-box visuals, but theming is opinionated (custom `theme` object, not CSS variables). Hard to map `--pl-*` tokens into Nivo's theme shape. |
| **ECharts** | Canvas-based, not SVG. No React primitives — imperative API. Heavy bundle (~1 MB). Overkill for dashboard charts. |
| **Victory** | Solid but unmaintained (Formidable sunset). Last release 2023. Security risk. |
| **Chart.js + react-chartjs-2** | Canvas-based. Imperative plugin system. Theming requires deep plugin hooks. |
| **Raw D3** | Too low-level for component consumption. We'd end up building visx ourselves. |
| **Tremor** | Tightly coupled to Tailwind. We use CSS modules + design tokens; Tailwind is not in this repo. |

## API sketches

The API follows `@protolabsai/ui` conventions: a single import surface (`@protolabsai/ui/charts`), classname-forward, design-token-driven.

### `Chart` — shared wrapper

```tsx
import { Chart } from "@protolabsai/ui/charts";

<Chart
  width={600}
  height={300}
  margin={{ top: 16, right: 16, bottom: 32, left: 48 }}
  xAxis={{ label: "Date" }}
  yAxis={{ label: "Value" }}
  tooltip
  legend
  responsive
>
  {/* child series */}
</Chart>
```

### `LineChart`

```tsx
<Chart responsive xAxis={{ label: "Date" }} yAxis={{ label: "Signups" }}>
  <LineChart
    data={signups}
    xAccessor={(d) => d.date}
    yAccessor={(d) => d.value}
    color="var(--pl-color-accent)"
    strokeWidth={2}
    showDots
  />
</Chart>
```

### `BarChart` (grouped)

```tsx
<Chart responsive xAxis={{ label: "Week" }} yAxis={{ label: "Downloads" }}>
  <BarChart
    data={downloads}
    xAccessor={(d) => d.week}
    yAccessor={(d) => d.count}
    groupBy={(d) => d.platform}
    colors={["var(--pl-color-accent)", "var(--pl-color-neutral-500)"]}
  />
</Chart>
```

### `PieChart`

```tsx
<PieChart
  data={sources}
  valueAccessor={(d) => d.percentage}
  colorAccessor={(d) => d.label}
  innerRadius={0.6} // donut
  legend
/>
```

### Design principles

1. **Composition over configuration.** `Chart` provides axes/grid/tooltip. Series components (`LineChart`, `BarChart`) provide the data visualization. Compose them.
2. **Design tokens for colors.** Colors accept `var(--pl-*)` references. No hex/rgba literals in component props. The `colors` prop on multi-series charts takes an array of CSS variable references.
3. **Responsive by default.** `responsive` on `Chart` wraps content in `@visx/responsive`'s `ParentSize`. Dimensions become optional.
4. **Accessible.** Axes render as proper SVG `<text>`. Tooltips are keyboard-navigable. Charts degrade gracefully without JavaScript (static SVG fallback).
5. **Tree-shakeable.** Each chart component is a named export. Importing `LineChart` does not pull in `PieChart` or `Heatmap`.

## Package structure

```
packages/ui/src/
├── charts.tsx          # Public exports: Chart, LineChart, BarChart, AreaChart, PieChart, ...
├── charts/
│   ├── Chart.tsx       # Shared wrapper (axes, grid, tooltip, legend, responsive)
│   ├── LineChart.tsx
│   ├── BarChart.tsx
│   ├── AreaChart.tsx
│   ├── PieChart.tsx
│   ├── Sparkline.tsx
│   └── types.ts        # Shared types: Margin, AxisConfig, ChartData, etc.
├── styles/
│   └── charts.css      # Chart-specific tokens and minimal structural CSS
└── Charts.stories.tsx  # Storybook stories
```

**package.json export:**

```json
"./charts": {
  "import": "./src/charts.tsx",
  "types": "./src/charts.tsx"
}
```

The internal structure uses a `charts/` subdirectory to keep component implementations separate from the barrel export, matching the pattern used by `primitives/`, `data/`, etc.

## Theming approach

### Token map

| Chart property | Design token |
|---|---|
| Axis stroke | `var(--pl-color-neutral-200)` |
| Axis label text | `var(--pl-color-neutral-600)` |
| Tick text | `var(--pl-color-neutral-500)` |
| Grid line | `var(--pl-color-neutral-100)` |
| Series color palette | `var(--pl-color-accent)`, `var(--pl-color-neutral-500)`, `var(--pl-color-success)`, `var(--pl-color-warning)`, `var(--pl-color-error)`, `var(--pl-color-info)` |
| Tooltip background | `var(--pl-color-surface-elevated)` |
| Tooltip text | `var(--pl-color-text-primary)` |
| Crosshair | `var(--pl-color-neutral-300)` |
| Legend text | `var(--pl-color-text-secondary)` |

### Dark mode

visx components are unstyled, so all colors come from CSS variables. Dark mode works automatically through the existing `[data-theme="dark"]` selector pattern in `@protolabsai/design`. No chart-specific dark mode code needed.

### `colorScheme` prop

For convenience, a `colorScheme` prop on multi-series charts accepts a named palette:

```tsx
<BarChart colorScheme="categorical" />   // full spectrum
<BarChart colorScheme="sequential" />    // single-hue gradient
<BarChart colorScheme="divergent" />     // positive/negative
```

Each scheme maps to `--pl-chart-*` tokens defined in `charts.css`. Users can override these tokens at the CSS level for custom branding.

## Storybook plan

Stories follow the existing `@protolabsai/ui` Storybook conventions:

```
Components/
├── Charts/
│   ├── Introduction          # Overview, installation, dependency note
│   ├── LineChart             # Variants: basic, multi-series, with dots, stepped, smoothed
│   ├── BarChart              # Variants: basic, grouped, stacked, horizontal
│   ├── AreaChart             # Variants: basic, stacked, gradient fill
│   ├── PieChart              # Variants: pie, donut, with legend
│   ├── ScatterChart          # Variants: basic, bubble, with labels
│   ├── Heatmap               # Variants: basic, with legend, custom color scale
│   ├── Sparkline             # Variants: line, bar, positive/negative
│   └── Composition           # Dashboard mockup: multiple charts in a Grid
```

Each story includes:
- **Controls** for toggling props (`showDots`, `responsive`, `strokeWidth`, `innerRadius`)
- **A11y checks** via Storybook's `@storybook/addon-a11y`
- **Dark mode** variant via `[data-theme="dark"]` wrapper

### Dependency note

The visx packages are optional peer dependencies. The `Introduction` story documents:

```bash
pnpm add @visx/axis @visx/grid @visx/legend @visx/responsive \
  @visx/scale @visx/shape @visx/tooltip @visx/xychart @visx/heatmap
```

Applications that don't use charts pay zero bundle cost.

## Implementation order

### Phase 1 — foundation (MVP)

1. Add `@visx/*` dependencies to `packages/ui/package.json` (peer + dev)
2. Create `src/charts/types.ts` — shared types (`Margin`, `AxisConfig`, `ChartDatum`, `ColorScheme`)
3. Create `src/charts/Chart.tsx` — responsive wrapper, axes, grid, tooltip, legend
4. Create `src/styles/charts.css` — chart tokens and minimal structural styles
5. Create `src/charts.tsx` — barrel exports
6. Create `src/Charts.stories.tsx` — `Introduction` + `Chart` base stories
7. Add `"./charts"` export to `package.json`

### Phase 2 — Tier 1 components

1. `LineChart.tsx` + stories
2. `BarChart.tsx` + stories
3. `AreaChart.tsx` + stories
4. Changeset

### Phase 3 — Tier 2 components

1. `PieChart.tsx` + stories
2. `ScatterChart.tsx` + stories
3. `Sparkline.tsx` + stories
4. `Heatmap.tsx` + stories (requires `@visx/heatmap`)

### Phase 4 — Tier 3 + polish

1. `RadarChart`, `TreeMap`, `Gauge`, `Timeline`
2. Lab leaderboard migration (replace ad-hoc charts in `apps/payload/`)
3. Admin dashboard charts
4. Documentation in `docs/reference/charts.md`

## Tradeoffs

| Tradeoff | Choice | Rationale |
|---|---|---|
| Library weight | visx (D3 underpinnings) | Tree-shaking limits bundle to what's used. D3 is a well-known dependency — many apps already include it. |
| Learning curve | visx composability | Team needs to understand D3 scales + visx component model. Higher initial ramp than Recharts, lower ceiling. |
| Canvas vs SVG | SVG | SVG integrates with our CSS token system. Canvas would require a separate theming pipeline. SVG handles our data volumes (hundreds of points, not thousands). |
| Responsive strategy | `@visx/responsive` (`ParentSize`) | Standard visx pattern. No custom resize observer needed. |
| CSS-in-JS vs CSS modules | CSS modules + design tokens | Matches existing `@protolabsai/ui` conventions. visx's unstyled output means we only need structural CSS (positioning, cursors), not visual CSS (colors, fonts). |

## Open questions

1. **Animation.** Should charts animate on mount/data change? `framer-motion` is already a dependency. visx has `@visx/react-spring` for transitions. Decision: start without animation, add in Phase 4 if needed.
2. **Data loading pattern.** Should chart components accept a loading/error state, or leave that to the consumer? Leaning toward consumer-managed (wrapping `<Chart>` in `<Skeleton>`) to keep the chart API focused on visualization.
3. **Lab leaderboard real-time updates.** The Lab leaderboard uses Supabase real-time subscriptions. Does the chart module need a real-time data hook, or is that application-layer? Decision: application-layer. Charts render data; they don't fetch it.
