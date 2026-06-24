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
import { blogPostingSchema } from "../../_lib/structured-data";

// DB-driven post body — opt out of static prerender (same as the homepage / index) so
// a re-seed (e.g. updated content, new links) shows without an image rebuild, and a
// post published after the build resolves instead of caching a 404.
export const dynamic = "force-dynamic";

type PublicationDetail = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  body?: unknown;
  body_markdown?: string | null;
  scheduled_date?: string | null;
  published_date?: string | null;
  original_written_date?: string | null;
  is_backdated?: boolean | null;
  updatedAt?: string | null;
  channel: string;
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

/** The hero upload, populated (depth > 0) — null when unset or not yet resolved. */
function heroOf(post: PublicationDetail) {
  const h = post.hero_image;
  return h && typeof h === "object" && h.url ? h : null;
}

// Some stored Lexical bodies carry heading nodes with `level` instead of
// Payload's `tag` (a body-generator mismatch — root cause tracked in beads).
// The default heading converter then calls createElement(node.tag) with tag
// undefined and 500s the whole page. Backfill `tag` from `level` so RichText
// renders; a no-op for well-formed bodies.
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

async function fetchPostBySlugOrId(slugOrId: string): Promise<PublicationDetail | null> {
  const payload = await getPayload({ config });
  const bySlug = await payload.find({
    collection: "publications",
    where: { slug: { equals: slugOrId } },
    limit: 1,
  });
  if (bySlug.docs.length > 0) return bySlug.docs[0] as unknown as PublicationDetail;

  try {
    const byId = await payload.findByID({
      collection: "publications",
      id: slugOrId,
    });
    return byId as unknown as PublicationDetail;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await fetchPostBySlugOrId(slug);
  if (!post) return { title: "Not found" };
  const path = `/blog/${post.slug ?? slug}`;
  const description = post.excerpt ?? undefined;
  const publishedTime = post.published_date ?? post.scheduled_date ?? undefined;
  // og:image chain: a hero image (if set) wins; otherwise the colocated
  // opengraph-image.tsx generates the per-post card. Setting `images` here
  // overrides the generated card.
  const hero = heroOf(post);
  // Prefer the 1200×630 crop for the social card; fall back to the original.
  const ogUrl = hero ? (hero.sizes?.og?.url ?? hero.url!) : undefined;
  const images = ogUrl ? [{ url: ogUrl, alt: hero!.alt ?? post.title }] : undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: path,
      publishedTime: publishedTime ?? undefined,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await fetchPostBySlugOrId(slug);

  if (!post) notFound();
  if (post.channel !== "blog" || post.pub_status !== "published") notFound();

  const date = post.published_date ?? post.scheduled_date;
  const hero = heroOf(post);
  const heroImage = hero?.sizes?.og?.url ?? hero?.url ?? undefined;

  return (
    <>
      <JsonLd
        data={blogPostingSchema({
          title: post.title,
          slugOrId: post.slug ?? String(post.id),
          excerpt: post.excerpt,
          published_date: post.published_date,
          scheduled_date: post.scheduled_date,
          updatedAt: post.updatedAt,
          image: heroImage,
        })}
      />
      <Section>
      <article className="pl-container">
        <Link href="/blog" className="pl-link" style={{ fontSize: 12, fontFamily: "var(--pl-font-mono)" }}>
          ← Blog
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
          {post.title}
        </h1>
        <Eyebrow>
          {date?.slice(0, 10) ?? "Unpublished"}
          {post.is_backdated && post.original_written_date && (
            <> · originally written {post.original_written_date.slice(0, 10)}</>
          )}
        </Eyebrow>
        {post.excerpt && <Lead style={{ marginTop: "1rem" }}>{post.excerpt}</Lead>}
        {post.body_markdown ? (
          <MarkdownBody>{post.body_markdown}</MarkdownBody>
        ) : (
          <Prose>
            {post.body ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              <RichText data={normalizeLexical(structuredClone(post.body)) as any} />
            ) : (
              <p style={{ color: "var(--pl-color-fg-muted)" }}>No body content yet.</p>
            )}
          </Prose>
        )}
      </article>
      </Section>
    </>
  );
}
