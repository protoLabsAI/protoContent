import type { MetadataRoute } from "next";
import { getPayload } from "payload";
import config from "@payload-config";

// Generated at request time so it can read the DB + the runtime SITE_URL.
// protopen #46 / F6 flagged the missing sitemap (robots.txt already exists).
export const dynamic = "force-dynamic";

const BASE =
  process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://protolabs.studio";

type PubRow = { slug?: string | null; id: string | number; published_date?: string | null };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = ["", "/work", "/blog", "/learn", "/consulting"].map(
    (path) => ({ url: `${BASE}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.7 }),
  );

  let posts: MetadataRoute.Sitemap = [];
  let guides: MetadataRoute.Sitemap = [];
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "publications",
      where: {
        and: [{ channel: { equals: "blog" } }, { pub_status: { equals: "published" } }],
      },
      sort: "-published_date",
      limit: 500,
    });
    posts = (result.docs as unknown as PubRow[]).map((p) => ({
      url: `${BASE}/blog/${p.slug ?? p.id}`,
      lastModified: p.published_date ?? undefined,
      changeFrequency: "monthly",
      priority: 0.6,
    }));

    const learn = await payload.find({
      collection: "tutorials",
      where: { pub_status: { equals: "published" } },
      sort: ["series", "order"],
      limit: 500,
    });
    guides = (learn.docs as unknown as PubRow[]).map((g) => ({
      url: `${BASE}/learn/${g.slug ?? g.id}`,
      lastModified: g.published_date ?? undefined,
      changeFrequency: "monthly",
      priority: 0.6,
    }));
  } catch {
    // DB unavailable (e.g. at build) — ship the static routes only.
    posts = [];
    guides = [];
  }

  return [...staticRoutes, ...posts, ...guides];
}
