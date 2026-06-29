/**
 * Schema.org structured data (JSON-LD) builders.
 *
 * Rendered by the JsonLd component. Everything here is app-controlled data;
 * the one untrusted surface is post title/excerpt from the DB, which JsonLd
 * escapes on serialization.
 *
 * URLs resolve against SITE_URL at runtime (server process env), falling back
 * to the canonical prod origin — same chain as layout's metadataBase, sitemap,
 * and feed. Stable @id anchors let the Organization be referenced (publisher,
 * provider, author) across every page instead of re-declared.
 */

const BASE =
  process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "https://protolabs.studio";

const ORG_ID = `${BASE}/#organization`;
const SITE_ID = `${BASE}/#website`;

const ORG_DESCRIPTION =
  "An indie studio running experiments in the open — and sharing the patterns that build them.";

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "protoLabs.studio",
    url: `${BASE}/`,
    logo: `${BASE}/protolabs-icon-outline.svg`,
    description: ORG_DESCRIPTION,
    slogan: "We build systems that build themselves.",
    sameAs: [
      "https://github.com/protoLabsAI",
      "https://huggingface.co/protoLabsAI",
      "https://twitter.com/protoLabsAI",
      "https://substack.com/@protolabsai",
    ],
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID,
    name: "protoLabs.studio",
    url: `${BASE}/`,
    description: ORG_DESCRIPTION,
    publisher: { "@id": ORG_ID },
  };
}

export function consultingServiceSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${BASE}/consulting#service`,
    name: "protoLabs.studio — Consulting",
    url: `${BASE}/consulting`,
    description:
      "We set up automated dev pipelines, AI infrastructure you own, and custom agents tuned to your codebase. Pattern transfer, not retainer work.",
    provider: { "@id": ORG_ID },
    areaServed: "Worldwide",
    serviceType: ["AI infrastructure", "Agent orchestration", "Dev pipeline automation"],
    email: "hello@protolabs.consulting",
  };
}

type BlogPostInput = {
  title: string;
  slugOrId: string;
  excerpt?: string | null;
  published_date?: string | null;
  scheduled_date?: string | null;
  updatedAt?: string | null;
  /** Absolute image URL (hero rendition); defaults to the generated OG card. */
  image?: string | null;
};

export function blogPostingSchema(post: BlogPostInput) {
  const url = `${BASE}/blog/${post.slugOrId}`;
  const published = post.published_date ?? post.scheduled_date ?? undefined;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#post`,
    headline: post.title,
    ...(post.excerpt ? { description: post.excerpt } : {}),
    ...(published ? { datePublished: published } : {}),
    dateModified: post.updatedAt ?? published,
    url,
    mainEntityOfPage: url,
    // Only a real (hero) image — the per-post OG card lives at a hashed URL Next
    // injects into og:image; a hardcoded `/opengraph-image` path would 404.
    ...(post.image ? { image: [post.image] } : {}),
    author: { "@id": ORG_ID, name: "protoLabs.studio" },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
  };
}

type LearnGuideInput = {
  title: string;
  slugOrId: string;
  excerpt?: string | null;
  published_date?: string | null;
  updatedAt?: string | null;
  difficulty?: string | null;
  access?: string | null;
  /** Absolute image URL (hero rendition); defaults to the generated card. */
  image?: string | null;
};

export function learnGuideSchema(g: LearnGuideInput) {
  const url = `${BASE}/learn/${g.slugOrId}`;
  const published = g.published_date ?? undefined;
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#guide`,
    headline: g.title,
    ...(g.excerpt ? { description: g.excerpt } : {}),
    ...(published ? { datePublished: published } : {}),
    dateModified: g.updatedAt ?? published,
    url,
    mainEntityOfPage: url,
    ...(g.image ? { image: [g.image] } : {}),
    author: { "@id": ORG_ID, name: "protoLabs.studio" },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
    ...(g.difficulty ? { proficiencyLevel: g.difficulty } : {}),
    learningResourceType: "tutorial",
    isAccessibleForFree: g.access !== "paid",
  };
}
