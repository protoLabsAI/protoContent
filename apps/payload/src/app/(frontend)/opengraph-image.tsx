import { ImageResponse } from "next/og";

import {
  HERO_HEADLINE,
  HERO_HEADLINE_HIGHLIGHT,
  HERO_HEADLINE_PREFIX,
  HERO_LEDE,
} from "./_lib/marketing-copy";

/**
 * Open Graph image for the marketing surface — applies to every route
 * under app/(frontend) unless a sub-route declares its own opengraph-image.
 *
 * The visual mirrors the landing-page hero minus the CTAs: same tagline,
 * same gradient on "themselves.", same dark surface. When someone pastes
 * a protolabs.studio link into Discord / Twitter / LinkedIn, the preview
 * should read exactly the same as the page itself.
 *
 * Copy is imported from layout.tsx so future hero-text edits propagate
 * here automatically — no string drift between the live page and the
 * social preview.
 *
 * Next.js renders this on the edge at build/request time and serves it
 * at <route>/opengraph-image.png with a stable hash. No static PNG to
 * keep in sync with the live copy.
 */

export const runtime = "edge";
export const alt = `protoLabs.studio — ${HERO_HEADLINE} ${HERO_LEDE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0a0a0c",
          color: "#ededed",
          fontFamily:
            "Geist, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          padding: "80px 96px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Eyebrow */}
        <div
          style={{
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "0.04em",
            color: "#8b8b94",
            textTransform: "lowercase",
          }}
        >
          protoLabs.studio
        </div>

        {/* Headline + lede — same content as the hero, minus the CTAs. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              fontSize: 96,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              display: "flex",
              flexWrap: "wrap",
              gap: "0 24px",
              maxWidth: 1000,
            }}
          >
            <span>{HERO_HEADLINE_PREFIX}</span>
            <span
              style={{
                background:
                  "linear-gradient(135deg, #a78bfa 0%, #818cf8 50%, #6366f1 100%)",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {HERO_HEADLINE_HIGHLIGHT}
            </span>
          </div>

          <div
            style={{
              fontSize: 32,
              fontWeight: 400,
              lineHeight: 1.4,
              color: "#8b8b94",
              maxWidth: 980,
            }}
          >
            {HERO_LEDE}
          </div>
        </div>

        {/* Footer rule — subtle line for visual weight, no buttons. */}
        <div
          style={{
            height: 1,
            width: "100%",
            background: "rgba(255, 255, 255, 0.08)",
          }}
        />
      </div>
    ),
    size,
  );
}
