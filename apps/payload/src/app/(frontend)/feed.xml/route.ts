import { getPayload } from "payload";
import config from "@payload-config";

// Generated at request time so it reads the DB + the runtime SITE_URL, the
// same reasons sitemap.ts opts out of static prerender.
export const dynamic = "force-dynamic";

const BASE =
  process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://protolabs.studio";

type PubRow = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  published_date?: string | null;
  scheduled_date?: string | null;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function rfc822(date?: string | null): string {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toUTCString();
}

export async function GET(): Promise<Response> {
  let posts: PubRow[] = [];
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "publications",
      where: {
        and: [{ channel: { equals: "blog" } }, { pub_status: { equals: "published" } }],
      },
      sort: "-published_date",
      limit: 50,
    });
    posts = result.docs as unknown as PubRow[];
  } catch {
    // DB unavailable (e.g. at build) — ship an empty feed rather than 500.
    posts = [];
  }

  const items = posts
    .map((p) => {
      const url = `${BASE}/blog/${p.slug ?? p.id}`;
      const pubDate = rfc822(p.published_date ?? p.scheduled_date);
      return [
        "    <item>",
        `      <title>${escapeXml(p.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        pubDate ? `      <pubDate>${pubDate}</pubDate>` : "",
        p.excerpt ? `      <description>${escapeXml(p.excerpt)}</description>` : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>protoLabs.studio — Breakdowns</title>
    <link>${BASE}/blog</link>
    <atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Breakdowns of what we build, the patterns we steal, and the patterns we wish someone would steal from us.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;

  return new Response(feed, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      // Cheap to regenerate; let the edge hold it briefly and revalidate.
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
