/**
 * @protolabsai/design — canonical brand tokens. THE single source of truth.
 *
 * Edit here, then `pnpm build` regenerates dist/tokens.json + dist/tokens.css.
 * Nothing downstream (CSS vars, Tailwind preset, docs) is hand-maintained —
 * it all derives from these objects, so the spec and the shipped values can't
 * drift apart again (which is exactly what bit us before this package existed).
 *
 * Locked 2026-05-29 (dark). Light mode added 2026-06-09.
 *
 * THEMING / WHITE-LABEL
 * --------------------
 * `tokens` holds the DEFAULT (protoLabs dark) theme. `light` holds the light-mode
 * COLOR overrides (same keys). The build emits:
 *   :root { ...dark... }                          — default
 *   @media (prefers-color-scheme: light){:root}   — OS preference drives light
 *   :root[data-theme="light"|"dark"]              — explicit force (beats the media query)
 * Marketing stays dark by setting [data-theme="dark"]; apps inherit OS preference.
 * White-label: a consumer overrides the `--pl-color-*` (esp. accent/bg/fg) under
 * their own scope — our values are the default, theirs win where set.
 */

export const tokens = {
  color: {
    // ── Brand marks (theme-invariant — the literal brand colors) ──
    brand: {
      lavender: "#9b87f2", // the brand accent
      lavenderLight: "#b8a6f5", // hover, link-lift
      indigo: "#6366f1", // gradient end, secondary accent
      indigoBright: "#818cf8", // gradient midpoint
    },
    // ── Surfaces ──
    bg: "#0a0a0c", // default ground
    bgRaised: "#131316", // cards, panels, slight elevation
    bgSubtle: "#1c1c22", // table stripes, list hover targets
    bgHover: "#19191d", // interactive hover wash
    bgInset: "#060608", // sunken — code wells, deep inputs
    overlay: "rgba(0, 0, 0, 0.6)", // modal / drawer scrim
    // ── Text (three tiers + on-accent) ──
    fg: "#ededed", // primary
    fgMuted: "#a1a1aa", // secondary / labels
    fgSubtle: "#71717a", // tertiary / placeholder / disabled
    fgOnAccent: "#0a0a0c", // text/icon on an accent fill
    // ── Lines ──
    border: "rgba(255, 255, 255, 0.08)", // subtle 1px dividers
    borderStrong: "rgba(255, 255, 255, 0.18)", // emphasized borders, buttons
    // ── Interactive accent (the white-label swap point; = brand lavender) ──
    accent: "#9b87f2",
    accentHover: "#b8a6f5",
    accentFg: "#b8a6f5", // accent as text (links, active labels) on this ground
    focus: "#9b87f2", // focus-visible ring
    // ── Status — low-chroma, never neon. They mean something; not decoration. ──
    status: {
      success: "oklch(0.72 0.13 145)",
      warning: "oklch(0.78 0.12 75)",
      error: "oklch(0.64 0.16 25)",
      info: "oklch(0.68 0.12 230)",
    },
  },
  gradient: {
    // The one gradient — hero text fills + large brand moments only. Not UI chrome.
    brand: "linear-gradient(135deg, #9b87f2 0%, #818cf8 50%, #6366f1 100%)",
    brandLight: "linear-gradient(135deg, #7355e8 0%, #6366f1 50%, #4f46e5 100%)",
  },
  shadow: {
    glow: "0 0 80px rgba(155, 135, 242, 0.08)", // subtle lavender halo; brand moments only
    // The one UI shadow family — popovers, command palette, dialogs, drawers, toasts.
    popover: "0 8px 28px rgba(0, 0, 0, 0.5)",
  },
  font: {
    sans: '"Geist", system-ui, -apple-system, sans-serif',
    mono: '"Geist Mono", ui-monospace, "SF Mono", monospace',
    baseSize: "14px", // tools-grade density
    lineHeightBody: "1.6",
    lineHeightHeading: "1.2",
    weight: { body: "440", medium: "500" }, // Geist 400 reads thin on dark — a subtle lift, not bold
  },
  radius: "4px", // reads engineered; never 0, never bubbly
  space: { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px" },
  borderWidth: "1px",
  motion: {
    fast: "120ms", // hover (shipped)
    base: "200ms", // page transitions
    theme: "400ms", // theme switch
    loading: "1000ms",
    status: "2000ms", // status pulses
    ease: "ease",
    easeInOut: "ease-in-out",
    linear: "linear",
  },
};

/**
 * Light-mode COLOR overrides (apps; marketing stays dark). Same keys as
 * tokens.color, minus `brand` (the marks are invariant). Status colors are
 * darkened for contrast on a light ground; the accent darkens to clear AA on
 * white. Surfaces invert their elevation relation (cards become the lightest).
 */
export const light = {
  color: {
    bg: "#f7f7f8",
    bgRaised: "#ffffff",
    bgSubtle: "#eeeef1",
    bgHover: "#e7e7ec",
    bgInset: "#f0f0f3",
    overlay: "rgba(0, 0, 0, 0.35)",
    fg: "#18181b",
    fgMuted: "#52525b",
    fgSubtle: "#8e8e98",
    fgOnAccent: "#ffffff",
    border: "rgba(0, 0, 0, 0.10)",
    borderStrong: "rgba(0, 0, 0, 0.20)",
    accent: "#6d28d9",
    accentHover: "#5b21b6",
    accentFg: "#6d28d9",
    focus: "#7c5cf0",
    status: {
      success: "oklch(0.55 0.14 145)",
      warning: "oklch(0.62 0.13 75)",
      error: "oklch(0.55 0.19 25)",
      info: "oklch(0.55 0.17 255)",
    },
  },
  gradient: { brand: tokens.gradient.brandLight },
  shadow: { popover: "0 8px 24px rgba(0, 0, 0, 0.12)" },
};

export default tokens;
