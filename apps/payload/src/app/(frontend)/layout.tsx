import React from "react";

import { Nav } from "./_components/Nav";
import { Footer } from "./_components/Footer";

import "./styles.css";

// Marketing copy — single source of truth for the hero. Imported by
// page.tsx (the live hero), opengraph-image.tsx (the social preview),
// and the metadata block below (page/OG/Twitter descriptions). Update
// here once; every surface that mentions the tagline follows.
//
// HEADLINE is split so the OG image and the hero can apply gradient
// styling to just the highlighted word ("themselves.") while keeping
// the prefix in default color.
export const HERO_HEADLINE_PREFIX = "We build systems that build";
export const HERO_HEADLINE_HIGHLIGHT = "themselves.";
export const HERO_HEADLINE = `${HERO_HEADLINE_PREFIX} ${HERO_HEADLINE_HIGHLIGHT}`;
export const HERO_LEDE =
  "An indie studio running experiments in the open — and sharing the patterns that build them.";

export const metadata = {
  title: {
    default: `protoLabs.studio — ${HERO_HEADLINE}`,
    template: "%s — protoLabs.studio",
  },
  description: `${HERO_HEADLINE} ${HERO_LEDE}`,
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    type: "website",
    siteName: "protoLabs.studio",
    title: "protoLabs.studio",
    description: `${HERO_HEADLINE} ${HERO_LEDE}`,
    // image is auto-injected by the colocated opengraph-image.tsx
  },
  twitter: {
    card: "summary_large_image",
    site: "@protoLabsAI",
    title: "protoLabs.studio",
    description: `${HERO_HEADLINE} ${HERO_LEDE}`,
    // image is auto-injected by the colocated twitter-image.tsx
  },
};

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" type="image/svg+xml" href="/protolabs-icon-outline.svg" />
      </head>
      <body>
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
