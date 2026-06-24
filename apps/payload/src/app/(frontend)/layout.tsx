import React from "react";

import { Nav } from "./_components/Nav";
import { Footer } from "./_components/Footer";
import { JsonLd } from "./_components/JsonLd";
import { HERO_HEADLINE, HERO_LEDE } from "./_lib/marketing-copy";
import { organizationSchema, websiteSchema } from "./_lib/structured-data";

// Brand design system: tokens + base layer, then the component styles.
// styles.css now only aliases the local var names to these and carries the
// page-specific layout that isn't (yet) in the component lib.
import "@protolabsai/design/css";
import "@protolabsai/ui/styles.css";
import "./styles.css";

export const metadata = {
  title: {
    default: `protoLabs.studio — ${HERO_HEADLINE}`,
    template: "%s — protoLabs.studio",
  },
  description: `${HERO_HEADLINE} ${HERO_LEDE}`,
  // Server-rendered metadata, so SITE_URL is read at runtime. NEXT_PUBLIC_* is
  // inlined at build time and can't be overridden in the prod container — that
  // was leaking og:image = http://localhost:3000 into prod (protopen #46 / F3).
  // The fallback is the canonical prod origin, so previews resolve even with no
  // env set; local dev sets SITE_URL=http://localhost:3000.
  metadataBase: new URL(
    process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://protolabs.studio",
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
  // Marketing follows OS preference: @protolabsai/design tokens adapt via
  // @media prefers-color-scheme without a [data-theme] force.
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" type="image/svg+xml" href="/protolabs-icon-outline.svg" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="protoLabs.studio — Breakdowns"
          href="/feed.xml"
        />
      </head>
      <body>
        {/* Site-wide structured data — Organization + WebSite, referenced by
            @id from per-page schema (BlogPosting publisher, Service provider). */}
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
