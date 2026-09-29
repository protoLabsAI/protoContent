/**
 * @protolabsai/design — Tailwind preset. Maps the brand tokens into the theme
 * so utilities like `bg-bg`, `text-fg-muted`, `rounded`, `shadow-glow`,
 * `font-mono`, `bg-brand-gradient` resolve to the locked values.
 *
 *   // tailwind.config.{js,ts}
 *   presets: [require("@protolabsai/design/tailwind")]
 *
 * Reads the generated dist/tokens.json so it never drifts from src/tokens.js.
 */

const tokens = require("../dist/tokens.json");
const c = tokens.color;

module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: c.brand.lavender,
          lavender: c.brand.lavender,
          "lavender-light": c.brand.lavenderLight,
          indigo: c.brand.indigo,
          "indigo-bright": c.brand.indigoBright,
        },
        bg: c.bg,
        "bg-raised": c.bgRaised,
        fg: c.fg,
        "fg-muted": c.fgMuted,
        "brand-border": c.border,
        "brand-border-strong": c.borderStrong,
        success: c.status.success,
        warning: c.status.warning,
        error: c.status.error,
        info: c.status.info,
      },
      fontFamily: {
        sans: [tokens.font.sans],
        mono: [tokens.font.mono],
      },
      fontSize: {
        base: tokens.font.baseSize,
        // Type scale from tokens.font.size — `ui-` prefixed on purpose so it
        // never shadows Tailwind's default xs/sm/lg/xl (that would silently
        // resize existing consumers). Values sourced from dist, never literal px.
        "ui-3xs": tokens.font.size["3xs"],
        "ui-2xs": tokens.font.size["2xs"],
        "ui-xs": tokens.font.size.xs,
        "ui-sm": tokens.font.size.sm,
        "ui-base": tokens.font.size.base,
        "ui-lg": tokens.font.size.lg,
        "ui-xl": tokens.font.size.xl,
      },
      borderRadius: {
        DEFAULT: tokens.radius,
        md: tokens.radiusMd,
        lg: tokens.radiusLg,
        xl: tokens.radiusXl,
        full: tokens.radiusPill,
      },
      spacing: tokens.space,
      boxShadow: {
        glow: tokens.shadow.glow,
      },
      backgroundImage: {
        "brand-gradient": tokens.gradient.brand,
      },
      transitionDuration: {
        fast: tokens.motion.fast,
        base: tokens.motion.base,
        theme: tokens.motion.theme,
      },
    },
  },
};
