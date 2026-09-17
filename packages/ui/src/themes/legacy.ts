import type { ThemeMode } from "./base";

// FROZEN — never edit. The @protolabsai/ui 0.61.0 value of every built-in family token that
// changed in 0.62.0. 0.61.0 persisted family looks WITHOUT an `edits` list, so the panel
// recovers a 0.61 blob's edits by elimination: a token is the user's edit only if it matches
// neither the family's current value nor its 0.61.0 value (a stale palette value is not an
// edit). Blobs written by 0.62.0+ record `edits`, so a later palette change needs no entry.
export const FAMILY_VALUES_0_61: Record<string, Partial<Record<ThemeMode, Record<string, string>>>> = {
  "nord": {
    dark: {
      "--pl-color-fg": "#d8dee9",
      "--pl-color-fg-muted": "#b5bbc5",
      "--pl-color-border-strong": "#4c566a",
      "--pl-color-chart-axis": "#b5bbc5",
    },
  },
  "dracula": {
    dark: {
      "--pl-color-fg-muted": "#8e9fd4",
      "--pl-color-chart-axis": "#8e9fd4",
    },
  },
  "solarized": {
    dark: {
      "--pl-color-fg": "#9eacac",
      "--pl-color-fg-muted": "#8a9c9e",
      "--pl-color-chart-axis": "#8a9c9e",
    },
    light: {
      "--pl-color-fg": "#50656c",
      "--pl-color-fg-muted": "#5e747c",
      "--pl-color-chart-axis": "#5e747c",
    },
  },
  "gruvbox": {
    dark: {
      "--pl-color-fg": "#ebdbb2",
      "--pl-color-fg-muted": "#a89984",
      "--pl-color-chart-axis": "#a89984",
    },
  },
  "catppuccin": {
    dark: {
      "--pl-color-bg-subtle": "#585b70",
      "--pl-color-bg-hover": "#45475a",
    },
    light: {
      "--pl-color-bg-inset": "#dce0e8",
      "--pl-color-fg-muted": "#696c82",
      "--pl-color-chart-axis": "#696c82",
    },
  },
  "rose-pine": {
    dark: {
      "--pl-color-fg-muted": "#908caa",
      "--pl-color-chart-axis": "#908caa",
    },
    light: {
      "--pl-color-fg-muted": "#706c8a",
      "--pl-color-chart-axis": "#706c8a",
    },
  },
  "tokyo-night": {
    dark: {
      "--pl-color-bg-subtle": "#414868",
      "--pl-color-bg-hover": "#3b4261",
      "--pl-color-fg-muted": "#a9b1d6",
      "--pl-color-chart-axis": "#a9b1d6",
    },
    light: {
      "--pl-color-fg": "#274eab",
      "--pl-color-fg-muted": "#50609d",
      "--pl-color-chart-axis": "#50609d",
    },
  },
  "one": {
    dark: {
      "--pl-color-fg": "#abb2bf",
      "--pl-color-fg-muted": "#979ead",
      "--pl-color-border-strong": "#3e4451",
      "--pl-color-chart-axis": "#979ead",
    },
    light: {
      "--pl-color-fg-muted": "#696c77",
      "--pl-color-chart-axis": "#696c77",
    },
  },
  "everforest": {
    dark: {
      "--pl-color-bg": "#2d353b",
      "--pl-color-bg-raised": "#343f44",
      "--pl-color-bg-subtle": "#475258",
      "--pl-color-bg-hover": "#3d484d",
      "--pl-color-bg-inset": "#232a2e",
      "--pl-color-status-success": "#83c092",
    },
    light: {
      "--pl-color-bg-inset": "#efebd4",
      "--pl-color-fg": "#5c6a72",
      "--pl-color-fg-muted": "#667565",
      "--pl-color-chart-axis": "#667565",
    },
  },
  "kanagawa": {
    dark: {
      "--pl-color-bg-subtle": "#3f3f4f",
      "--pl-color-fg-muted": "#968dac",
      "--pl-color-chart-axis": "#968dac",
    },
    light: {
      "--pl-color-bg-inset": "#d5cea3",
      "--pl-color-fg": "#545464",
      "--pl-color-fg-muted": "#6f6488",
      "--pl-color-chart-axis": "#6f6488",
    },
  },
};
