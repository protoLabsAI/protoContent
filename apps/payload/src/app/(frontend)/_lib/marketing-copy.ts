// Marketing copy — single source of truth for the homepage hero tagline.
//
// This module is intentionally side-effect-free: no React, no Next.js
// imports, no runtime work. Just exported string constants. Lives in
// `_lib/` (Next.js convention for non-route private modules) so the
// underscore prefix tells the App Router not to treat it as a route.
//
// Imported by: layout.tsx (metadata block), page.tsx (the live hero),
// opengraph-image.tsx (the social-preview render), Footer.tsx (tagline).
//
// Why this file exists separately from layout.tsx: layout.tsx imports
// Footer, and Footer imports HERO_HEADLINE. Pulling the constants out
// of layout.tsx removes the Footer↔layout cycle without giving up the
// single-import surface.

// HEADLINE is split so the OG image and the live hero can apply gradient
// styling to just the highlighted word ("themselves.") while keeping
// the prefix in default color.
export const HERO_HEADLINE_PREFIX = "We build systems that build";
export const HERO_HEADLINE_HIGHLIGHT = "themselves.";
export const HERO_HEADLINE = `${HERO_HEADLINE_PREFIX} ${HERO_HEADLINE_HIGHLIGHT}`;

export const HERO_LEDE =
  "An indie studio running experiments in the open — and sharing the patterns that build them.";
