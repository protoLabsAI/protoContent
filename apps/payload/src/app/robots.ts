import type { MetadataRoute } from "next";

// NOTE: this lives at the app root, not in (frontend) alongside sitemap.ts.
// With two root route groups ((frontend) + (payload)) and no shared root
// layout, a robots.ts inside (frontend) silently fails to register as
// /robots.txt — verified absent from the prod build's route table. sitemap.ts
// resolves fine in the group; robots does not. At the app root it registers.

// Generated at request time so it reads the runtime SITE_URL — same reason
// sitemap.ts opts out of static prerender.
export const dynamic = "force-dynamic";

// Point crawlers at the sitemap and keep the Payload admin + API out of the
// index. Cloudflare also injects a managed robots.txt at the edge (AI-train
// disallowed, search allowed) — that block carries no Sitemap directive and
// doesn't fence /admin, which is exactly what this adds.
const BASE =
  process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://protolabs.studio";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
