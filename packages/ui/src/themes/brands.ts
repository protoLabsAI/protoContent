import { variant } from "./build";
import type { ThemeFamily } from "./types";

// Brands — client/partner brand looks, harvested from a partner's extracted palette.
// The protoLabs "low-chroma, never neon" rule doesn't bind these (a brand yellow runs
// hotter than the house neutrals), but every contrast and separation check in rules.ts
// still does, so a brand color that misses the shipping bar is retuned in place.

export const BRAND_FAMILIES: ThemeFamily[] = [
  {
    id: "nava",
    name: "Nava",
    group: "Brands",
    blurb: "Nava Benefits: warm brand yellow and teal-green on near-black; the same yellow, darkened, on cool white.",
    // Nava Benefits (navabenefits.com) — brand yellow #ffcb5d leads, teal-green carries the
    // gradient's mid stop. Values from the design-system plugin's theme_generate over Nava's
    // extracted brand; the only shipping-bar edit is `warning` (see below).
    dark: variant({
      bg: "#020b12",
      inset: "#00070e",
      raised: "#0d1419",
      hover: "#141a1f",
      subtle: "#171d22",
      overlay: "rgba(0, 0, 0, 0.6)",
      fg: "#eaeef1",
      muted: "#9ca3a8",
      faint: "#6c7378",
      border: "rgba(255, 255, 255, 0.08)",
      borderStrong: "rgba(255, 255, 255, 0.18)",
      accent: "#ffcb5d",
      accentHover: "#ffedd0",
      accentFg: "#ffedd0",
      onAccent: "#020b12",
      success: "#7bb868",
      // Generated warning #e3ac58 sat ~8° of OKLCH hue off the yellow accent with ΔL < 0.12
      // (collides in rules.ts). Moved toward orange — oklch H≈53 (>25° from the accent's ≈84)
      // and L≈0.79, still ≥3:1 on bg/raised and ΔL 0.16 from error so the two stay distinct.
      warning: "#ffa264",
      error: "#d9614f",
      info: "#18a7ce",
      series: ["#c69b3b", "#d98c69", "#c398e9", "#78b1ff", "#00c7e9", "#00ad95", "#d7839e", "#a09e42"],
      grid: "rgba(255, 255, 255, 0.06)",
      gradient: ["#ffcb5d", "#45c6a5", "#47b4cb"],
    }),
    // Light: cool near-white ground, near-black ink, the brand yellow darkened to hold text.
    light: variant({
      bg: "#f2f8fd",
      inset: "#ebf1f6",
      raised: "#ffffff",
      hover: "#e1e8ed",
      subtle: "#e9eff4",
      overlay: "rgba(10, 22, 30, 0.35)",
      fg: "#16191b",
      muted: "#4e5459",
      faint: "#7e858a",
      border: "rgba(0, 0, 0, 0.1)",
      borderStrong: "rgba(0, 0, 0, 0.2)",
      accent: "#816000",
      accentHover: "#644e00",
      accentFg: "#644e00",
      onAccent: "#fcfeff",
      success: "#3e9540",
      // Generated warning #9e8100 collided with the accent the same way (~8° hue, ΔL < 0.12).
      // Moved toward orange — oklch H≈50 (>25° from the accent's ≈85) and darkened to L≈0.45
      // so it stays ≥3:1 on bg/raised and keeps ΔL 0.13 from error (hue gap alone is <30°).
      warning: "#873d00",
      error: "#d33b2b",
      info: "#0084b5",
      series: ["#815f00", "#985025", "#7768af", "#0078bc", "#008696", "#006b5a", "#925460", "#5a6405"],
      grid: "rgba(0, 0, 0, 0.06)",
      gradient: ["#816000", "#00ac91", "#006b5a"],
    }),
  },
];
