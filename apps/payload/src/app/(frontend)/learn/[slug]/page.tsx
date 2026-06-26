import { notFound } from "next/navigation";
import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Section } from "@protolabsai/ui/layout";
import { Lead, Prose } from "@protolabsai/ui/marketing";
import { JsonLd } from "../../_components/JsonLd";
import { MarkdownBody } from "../../_components/MarkdownBody";
import { learnGuideSchema } from "../../_lib/structured-data";

// DB-driven body — opt out of static prerender (same as the blog post page).
export const dynamic = "force-dynamic";

type TutorialDetail = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  body?: unknown;
  body_markdown?: string | null;
  difficulty?: string | null;
  est_time?: string | null;
  series?: string | null;
  access?: string | null;
  prerequisites?: string | null;
  published_date?: string | null;
  updatedAt?: string | null;
  pub_status: string;
  hero_image?:
    | {
        url?: string | null;
        alt?: string | null;
        caption?: string | null;
        sizes?: {
          og?: { url?: string | null } | null;
          hero?: { url?: string | null } | null;
        } | null;
      }
    | string
    | number
    | null;
};

function heroOf(t: TutorialDetail) {
  const h = t.hero_image;
  return h && typeof h === "object" && h.url ? h : null;
}

// Backfill heading `tag` from `level` so RichText renders bodies whose heading
// nodes carry `level` instead of Payload's `tag` (a body-generator mismatch).
function normalizeLexical<T>(node: T): T {
  if (!node || typeof node !== "object") return node;
  const n = node as Record<string, unknown>;
  if (n.type === "heading" && !n.tag) {
    n.tag = `h${(n.level as number) ?? 2}`;
  }
  if (Array.isArray(n.children)) n.children.forEach((c) => normalizeLexical(c));
  if (n.root) normalizeLexical(n.root);
  return node;
}

async function fetchBySlugOrId(slugOrId: string): Promise<TutorialDetail | null> {
  const payload = await getPayload({ config });
  const bySlug = await payload.find({
    collection: "tutorials",
    where: { slug: { equals: slugOrId } },
    limit: 1,
  });
  if (bySlug.docs.length > 0) return bySlug.docs[0] as unknown as TutorialDetail;
  try {
    const byId = await payload.findByID({ collection: "tutorials", id: slugOrId });
    return byId as unknown as TutorialDetail;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await fetchBySlugOrId(slug);
  if (!guide) return { title: "Not found" };
  const path = `/learn/${guide.slug ?? slug}`;
  const description = guide.excerpt ?? undefined;
  const hero = heroOf(guide);
  const ogUrl = hero ? (hero.sizes?.og?.url ?? hero.url!) : undefined;
  const images = ogUrl ? [{ url: ogUrl, alt: hero!.alt ?? guide.title }] : undefined;
  return {
    title: guide.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: guide.title,
      description,
      url: path,
      publishedTime: guide.published_date ?? undefined,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

export default async function LearnGuide({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await fetchBySlugOrId(slug);

  if (!guide) notFound();
  if (guide.pub_status !== "published") notFound();

  const hero = heroOf(guide);
  const heroImage = hero?.sizes?.og?.url ?? hero?.url ?? undefined;
  const meta = [guide.difficulty, guide.est_time, guide.access === "paid" ? "paid" : null]
    .filter(Boolean)
    .join(" · ");
  const prereqs = (guide.prerequisites ?? "")
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      <JsonLd
        data={learnGuideSchema({
          title: guide.title,
          slugOrId: guide.slug ?? String(guide.id),
          excerpt: guide.excerpt,
          published_date: guide.published_date,
          updatedAt: guide.updatedAt,
          difficulty: guide.difficulty,
          access: guide.access,
          image: heroImage,
        })}
      />
      <Section>
        <article className="pl-container">
          <Link href="/learn" className="pl-link" style={{ fontSize: 12, fontFamily: "var(--pl-font-mono)" }}>
            ← Learn
          </Link>
          {hero && (
            <figure style={{ margin: "1.5rem 0 0" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={hero.sizes?.hero?.url ?? hero.url!}
                alt={hero.alt ?? ""}
                style={{
                  width: "100%",
                  height: "auto",
                  borderRadius: "var(--pl-radius)",
                  border: "var(--pl-border-width) solid var(--pl-color-border)",
                  display: "block",
                }}
              />
              {hero.caption && (
                <figcaption style={{ marginTop: "0.5rem", fontSize: 13, color: "var(--pl-color-fg-muted)" }}>
                  {hero.caption}
                </figcaption>
              )}
            </figure>
          )}
          <h1 style={{ fontSize: "1.85rem", margin: "1.5rem 0 0.5rem", fontWeight: 500, letterSpacing: "-0.025em" }}>
            {guide.title}
          </h1>
          {meta && <Eyebrow>{meta}</Eyebrow>}
          {guide.excerpt && <Lead style={{ marginTop: "1rem" }}>{guide.excerpt}</Lead>}
          {prereqs.length > 0 && (
            <div
              style={{
                margin: "1.25rem 0 0",
                padding: "0.75rem 1rem",
                border: "var(--pl-border-width) solid var(--pl-color-border)",
                borderRadius: "var(--pl-radius)",
                fontSize: 14,
              }}
            >
              <Eyebrow>Before you start</Eyebrow>
              <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem", color: "var(--pl-color-fg-muted)" }}>
                {prereqs.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {guide.body_markdown ? (
            <MarkdownBody>{guide.body_markdown}</MarkdownBody>
          ) : (
            <Prose>
              {guide.body ? (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                <RichText data={normalizeLexical(structuredClone(guide.body)) as any} />
              ) : (
                <p style={{ color: "var(--pl-color-fg-muted)" }}>No content yet.</p>
              )}
            </Prose>
          )}
        </article>
      </Section>
    </>
  );
}
