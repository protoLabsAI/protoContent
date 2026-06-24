import { notFound } from "next/navigation";
import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Section } from "@protolabsai/ui/layout";
import { Lead, Prose } from "@protolabsai/ui/marketing";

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
  scheduled_date?: string | null;
  published_date?: string | null;
  original_written_date?: string | null;
  is_backdated?: boolean | null;
  channel: string;
  pub_status: string;
};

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
  // og:image is auto-injected by the colocated opengraph-image.tsx (the per-post
  // card); only the text needs overriding so shares stop inheriting the root card.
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
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
    },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await fetchPostBySlugOrId(slug);

  if (!post) notFound();
  if (post.channel !== "blog" || post.pub_status !== "published") notFound();

  const date = post.published_date ?? post.scheduled_date;

  return (
    <Section>
      <article className="pl-container">
        <Link href="/blog" className="pl-link" style={{ fontSize: 12, fontFamily: "var(--pl-font-mono)" }}>
          ← Blog
        </Link>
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
        <Prose>
          {post.body ? (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <RichText data={normalizeLexical(structuredClone(post.body)) as any} />
          ) : (
            <p style={{ color: "var(--pl-color-fg-muted)" }}>No body content yet.</p>
          )}
        </Prose>
      </article>
    </Section>
  );
}
