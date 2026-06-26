import { getPayload } from "payload";
import config from "@payload-config";

import { brandCard } from "../../_lib/og-card";

/**
 * Per-post Open Graph card. Renders the post's title on the studio's dark
 * brand surface (shared with every static route via _lib/og-card) — so a
 * shared blog link previews the post, not the landing page. Falls back to the
 * generic "Breakdowns" card if the slug has no post.
 *
 * Node runtime (not edge): it queries Payload for the post.
 */

export const alt = "protoLabs.studio — Breakdown";
export { size, contentType } from "../../_lib/og-card";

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
  return brandCard({ tag: "breakdown", title, subtitle: date });
}
