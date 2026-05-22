import React from "react";

import { Nav } from "./_components/Nav";
import { Footer } from "./_components/Footer";

import "./styles.css";

export const metadata = {
  title: {
    default: "protoLabs.studio — We build systems that build themselves.",
    template: "%s — protoLabs.studio",
  },
  description:
    "An AI-native indie studio with an open-source habit. Six substrates running on hardware we own. The games and the patterns that build them.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    type: "website",
    siteName: "protoLabs.studio",
    title: "protoLabs.studio",
    description:
      "An AI-native indie studio with an open-source habit. We build systems that build themselves.",
  },
  twitter: {
    card: "summary_large_image",
    site: "@protoLabsAI",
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
