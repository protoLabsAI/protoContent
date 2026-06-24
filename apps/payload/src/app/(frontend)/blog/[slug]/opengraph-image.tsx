import { ImageResponse } from "next/og";
import { getPayload } from "payload";
import config from "@payload-config";

/**
 * Per-post Open Graph card. Renders the post's title on the studio's dark
 * brand surface — so a shared blog link previews the post, not the landing
 * page. Falls back to the generic "Breakdowns" card if the slug has no post
 * (and the root opengraph-image.tsx is the floor for non-blog routes).
 *
 * Node runtime (not edge): it queries Payload for the post.
 */

export const alt = "protoLabs.studio — Breakdown";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Post = {
  title?: string;
  published_date?: string | null;
  scheduled_date?: string | null;
};

async function getPost(slug: string): Promise<Post | undefined> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "publications",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    });
    return res.docs[0] as Post | undefined;
  } catch {
    return undefined;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  const title = post?.title ?? "Breakdowns";
  const date = (post?.published_date ?? post?.scheduled_date)?.slice(0, 10);

  // Scale the title down as it gets longer so it always fits the card.
  const n = title.length;
  const titleSize = n > 96 ? 54 : n > 64 ? 66 : n > 38 ? 80 : 92;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0a0a0c",
          color: "#ededed",
          fontFamily: "Geist, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          padding: "80px 96px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Eyebrow — studio wordmark + a gradient "breakdown" tag. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "0.04em",
            color: "#8b8b94",
            textTransform: "lowercase",
          }}
        >
          <span>protoLabs.studio</span>
          <span style={{ color: "#3a3a42" }}>/</span>
          <span
            style={{
              background: "linear-gradient(135deg, #a78bfa 0%, #6366f1 100%)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            breakdown
          </span>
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

        {/* Footer — rule + date. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ height: 1, width: "100%", background: "rgba(255, 255, 255, 0.08)" }} />
          <div style={{ display: "flex", fontSize: 24, color: "#8b8b94" }}>{date ?? ""}</div>
        </div>
      </div>
    ),
    size,
  );
}
