// vega-specs.ts — the MINIMAL Vega-Lite specs the Charts/Vega-Lite stories render.
//
// Every spec here is deliberately bare: structure and data only. There is NO colour,
// fill or stroke value, no scale `scheme`/`range`, no `font`, no `background` and no
// `config`. All of the look comes from `vegaTheme()` at `@protolabsai/design/vega`,
// which is derived from the operator's live `--pl-*` tokens — so a chart follows the
// operator into dark or light instead of carrying its own hard-coded palette. The
// `encoding.color` channels below are *field references* (which series a mark belongs
// to), not colour literals; the theme's `range.category` paints them.
//
// The data covers the cases the theme has to survive: category labels past 40
// characters, nine-series charts (legend wrapping), negative values on bars and lines,
// and a signed/diverging heat map. `vega-stories.test.mjs` walks these at test time.

import type { TopLevelSpec } from "vega-lite";

/** A named, minimal Vega-Lite spec shown in the stories and the spec gallery. */
export interface VegaSpecEntry {
  /** Short human title, shown above the chart and in the gallery. */
  title: string;
  /** The MINIMAL spec — structure + data, no theming of any kind. */
  spec: TopLevelSpec;
}

// ── Generated data (deterministic; no Math.random so the gallery JSON is stable) ──

// Nine cohorts → a legend that must wrap. Values oscillate through zero, so the line
// chart also exercises negative values below the axis.
const LINE_COHORTS = ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India"];
const lineValues = LINE_COHORTS.flatMap((cohort, i) =>
  [1, 2, 3, 4, 5].map((week) => ({ cohort, week, value: Math.round(50 * Math.sin((i + 1) * 0.6 + week)) })),
);

// Nine products → another legend-wrap case; stacked, so values stay positive.
const STACK_PRODUCTS = ["Core", "Pro", "Team", "Scale", "Edge", "Vault", "Relay", "Atlas", "Pulse"];
const stackValues = STACK_PRODUCTS.flatMap((product, i) =>
  ["Q1", "Q2", "Q3", "Q4"].map((quarter, q) => ({ product, quarter, value: 20 + ((i * 7 + q * 5) % 30) })),
);

// A region × day grid of SIGNED deltas, symmetric around zero → a diverging heat map.
const HEAT_REGIONS = ["North", "South", "East", "West"];
const HEAT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const heatValues = HEAT_REGIONS.flatMap((region, r) =>
  HEAT_DAYS.map((day, d) => ({ region, day, delta: Math.round((r - 1.5) * 12 + (d - 2) * 9) })),
);

// Three channels across four months, stacked → positive area bands.
const AREA_CHANNELS = ["Organic", "Paid", "Referral"];
const areaValues = AREA_CHANNELS.flatMap((channel, c) =>
  ["Jan", "Feb", "Mar", "Apr"].map((month, m) => ({ channel, month, value: 10 + c * 6 + m * 4 })),
);

// Three tiers, four samples each → a small scatter.
const POINT_TIERS = ["Free", "Team", "Enterprise"];
const pointValues = POINT_TIERS.flatMap((tier, t) =>
  [1, 2, 3, 4].map((n) => ({ tier, throughput: 20 * n + t * 15, latency: 120 - 8 * n + t * 10 })),
);

export const SPECS = {
  // Horizontal bars with long category labels (>40 chars, to prove `labelLimit`) and
  // negative values (a wind-down segment runs past zero).
  Bar: {
    title: "Net change by segment",
    spec: {
      width: 280,
      height: 200,
      data: {
        values: [
          { segment: "Quarterly revenue from the EMEA enterprise segment", value: 128 },
          { segment: "Self-serve monthly subscriptions across every region", value: 54 },
          { segment: "Professional services and onboarding engagements", value: -37 },
          { segment: "Legacy perpetual licenses being wound down this year", value: -82 },
        ],
      },
      mark: "bar",
      encoding: {
        x: { field: "value", type: "quantitative", title: "Net change" },
        y: { field: "segment", type: "nominal", title: "Segment", sort: "-x" },
      },
    },
  },

  // Nine series (legend wraps) with values that cross zero.
  Line: {
    title: "Weekly delta by cohort (9 series)",
    spec: {
      width: 280,
      height: 200,
      data: { values: lineValues },
      mark: "line",
      encoding: {
        x: { field: "week", type: "ordinal", title: "Week" },
        y: { field: "value", type: "quantitative", title: "Delta" },
        color: { field: "cohort", type: "nominal", title: "Cohort" },
      },
    },
  },

  // Stacked area, three channels.
  Area: {
    title: "Acquisition mix over time",
    spec: {
      width: 280,
      height: 200,
      data: { values: areaValues },
      mark: "area",
      encoding: {
        x: { field: "month", type: "ordinal", title: "Month" },
        y: { field: "value", type: "quantitative", title: "Volume", stack: "zero" },
        color: { field: "channel", type: "nominal", title: "Channel" },
      },
    },
  },

  // Scatter, coloured by tier.
  Point: {
    title: "Latency vs. throughput",
    spec: {
      width: 280,
      height: 200,
      data: { values: pointValues },
      mark: "point",
      encoding: {
        x: { field: "throughput", type: "quantitative", title: "Throughput" },
        y: { field: "latency", type: "quantitative", title: "Latency (ms)" },
        color: { field: "tier", type: "nominal", title: "Tier" },
      },
    },
  },

  // Pie / donut via an arc mark.
  Arc: {
    title: "Share of spend",
    spec: {
      width: 240,
      height: 200,
      data: {
        values: [
          { category: "Compute", value: 42 },
          { category: "Storage", value: 27 },
          { category: "Network", value: 15 },
          { category: "Support", value: 11 },
          { category: "Other", value: 5 },
        ],
      },
      mark: "arc",
      encoding: {
        theta: { field: "value", type: "quantitative" },
        color: { field: "category", type: "nominal", title: "Category" },
      },
    },
  },

  // A diverging heat map: signed deltas, symmetric about zero.
  HeatMap: {
    title: "Signed daily delta by region (diverging)",
    spec: {
      width: 300,
      height: 200,
      data: { values: heatValues },
      mark: "rect",
      encoding: {
        x: { field: "day", type: "ordinal", title: "Day" },
        y: { field: "region", type: "nominal", title: "Region" },
        color: { field: "delta", type: "quantitative", title: "Delta" },
      },
    },
  },

  // Nine series stacked (legend wraps), positive values.
  StackedBar: {
    title: "Stacked mix by quarter (9 series)",
    spec: {
      width: 300,
      height: 220,
      data: { values: stackValues },
      mark: "bar",
      encoding: {
        x: { field: "quarter", type: "nominal", title: "Quarter" },
        y: { field: "value", type: "quantitative", title: "Units", stack: "zero" },
        color: { field: "product", type: "nominal", title: "Product" },
      },
    },
  },
} satisfies Record<string, VegaSpecEntry>;

/** The seven minimal chart kinds, in gallery order. */
export type ChartKind = keyof typeof SPECS;

/**
 * A bar chart with tooltips switched on at the mark. The tooltip's dark/light skin is
 * chosen by `vegaTooltipTheme()` from the same ground the chart sits on — hover it in
 * each column of the Tooltips story to see both.
 */
export const TOOLTIP_SPEC: VegaSpecEntry = {
  title: "Hover for a themed tooltip",
  spec: {
    width: 300,
    height: 200,
    data: {
      values: [
        { label: "Draft", value: 12 },
        { label: "In review", value: 23 },
        { label: "Approved", value: 31 },
        { label: "Shipped", value: 18 },
      ],
    },
    mark: { type: "bar", tooltip: true },
    encoding: {
      x: { field: "label", type: "nominal", title: "Status" },
      y: { field: "value", type: "quantitative", title: "Count" },
      color: { field: "label", type: "nominal", title: "Status" },
    },
  },
};

/** Every spec in this module — the chart kinds plus the tooltip spec. */
export const ALL_SPECS: VegaSpecEntry[] = [...Object.values(SPECS), TOOLTIP_SPEC];
