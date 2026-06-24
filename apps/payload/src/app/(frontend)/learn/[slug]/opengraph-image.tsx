import { getPayload } from "payload";
import config from "@payload-config";

import { brandCard } from "../../_lib/og-card";

/**
 * Per-guide Open Graph card. Renders the guide title on the studio's dark
 * brand surface (shared with every route via _lib/og-card), tagged `learn`.
 * Node runtime: it queries Payload for the guide.
 */

export const alt = "protoLabs.studio — Learn";
export { size, contentType } from "../../_lib/og-card";

type Guide = { title?: string; difficulty?: string | null; est_time?: string | null };

async function getGuide(slug: string): Promise<Guide | undefined> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "tutorials",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    });
    return res.docs[0] as Guide | undefined;
  } catch {
    return undefined;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  const title = guide?.title ?? "Learn";
  const subtitle = [guide?.difficulty, guide?.est_time].filter(Boolean).join(" · ");
  return brandCard({ tag: "learn", title, subtitle });
}
