/**
 * @protolabsai/design — canonical brand tokens. THE single source of truth.
 *
 * Edit here, then `pnpm build` regenerates dist/tokens.json + dist/tokens.css.
 * Nothing downstream (CSS vars, Tailwind preset, docs) is hand-maintained —
 * it all derives from this object, so the spec and the shipped values can't
 * drift apart again (which is exactly what bit us before this package existed).
 *
 * Locked 2026-05-29. Where visual-identity.md (spec) and the shipped site
 * (styles.css) disagreed, the shipped site won: 4px radius, #0a0a0c ground,
 * #ededed foreground, bordered (not filled) primary buttons.
 */

export const tokens = {
  color: {
    brand: {
      lavender: "#9b87f2", // the brand accent
      lavenderLight: "#b8a6f5", // hover, link-lift
      indigo: "#6366f1", // gradient end, secondary accent
      indigoBright: "#818cf8", // gradient midpoint
    },
    bg: "#0a0a0c", // default dark ground
    bgRaised: "#131316", // cards, slight elevation
    bgSubtle: "#1c1c22", // one step above raised — table stripes, list hover targets
    bgHover: "#19191d", // interactive hover wash on raised/ground surfaces
    fg: "#ededed", // primary text
    fgMuted: "#a1a1aa", // labels, secondary text — lifted one step for legibility on the dark ground
    border: "rgba(255, 255, 255, 0.08)", // subtle 1px dividers
    borderStrong: "rgba(255, 255, 255, 0.18)", // emphasized borders, buttons
    overlay: "rgba(0, 0, 0, 0.6)", // modal / drawer scrim
    // Status — low-chroma, never neon. They mean something; not decoration.
    status: {
      success: "oklch(0.72 0.13 145)",
      warning: "oklch(0.78 0.12 75)",
      error: "oklch(0.64 0.16 25)",
      info: "oklch(0.68 0.12 230)",
    },
  },
  gradient: {
    // The one gradient — hero text fills + large brand moments only. Not UI chrome.
    // Lavender → indigo-bright → indigo.
    brand: "linear-gradient(135deg, #9b87f2 0%, #818cf8 50%, #6366f1 100%)",
    brandLight: "linear-gradient(135deg, #7355e8 0%, #6366f1 50%, #4f46e5 100%)",
  },
  shadow: {
    glow: "0 0 80px rgba(155, 135, 242, 0.08)", // subtle lavender halo; brand moments only
    // The one UI shadow family — reserved for popovers, command palette, dialogs,
    // drawers, toasts (visual-identity §Geometry). Never on flat content.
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

export default tokens;
