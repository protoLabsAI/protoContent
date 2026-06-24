import { ImageResponse } from "next/og";

/**
 * Shared 1200×630 social card on the studio's dark brand surface.
 *
 * Every static marketing route (/work, /consulting, /blog index) and each
 * blog post renders one of these, so a shared link previews the page it
 * points at — not the generic landing card. The root opengraph-image.tsx
 * stays the floor for anything that doesn't opt in.
 *
 * Keep this import-light (only next/og) so the routes that use it can run
 * on the edge runtime; the per-post card adds its own DB lookup and runs on
 * Node, but the rendering is identical.
 */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const SURFACE = "#0a0a0c";
const FG = "#ededed";
const MUTED = "#8b8b94";
const FONT = "Geist, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";

export function brandCard({
  tag,
  title,
  subtitle,
}: {
  tag?: string;
  title: string;
  subtitle?: string;
}) {
  // Scale the title down as it grows so it always fits the card.
  const n = title.length;
  const titleSize = n > 96 ? 54 : n > 64 ? 66 : n > 38 ? 80 : 92;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: SURFACE,
          color: FG,
          fontFamily: FONT,
          padding: "80px 96px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Eyebrow — wordmark + a gradient section tag. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "0.04em",
            color: MUTED,
            textTransform: "lowercase",
          }}
        >
          <span>protoLabs.studio</span>
          {tag && (
            <>
              <span style={{ color: "#3a3a42" }}>/</span>
              <span
                style={{
                  background: "linear-gradient(135deg, #a78bfa 0%, #6366f1 100%)",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                {tag}
              </span>
            </>
          )}
        </div>

        {/* Title */}
        <div
          style={{
            display: "flex",
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            maxWidth: 1000,
          }}
        >
          {title}
        </div>

        {/* Footer — rule + subtitle. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ height: 1, width: "100%", background: "rgba(255, 255, 255, 0.08)" }} />
          <div style={{ display: "flex", fontSize: 24, color: MUTED, maxWidth: 1000 }}>
            {subtitle ?? ""}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
