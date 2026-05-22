import { notFound } from "next/navigation";
import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";
import { RichText } from "@payloadcms/richtext-lexical/react";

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
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await fetchPostBySlugOrId(slug);

  if (!post) notFound();
  if (post.channel !== "blog" || post.pub_status !== "published") notFound();

  const date = post.published_date ?? post.scheduled_date;

  return (
    <section className="section">
      <article className="container">
        <Link href="/blog" style={{ fontSize: 12, color: "var(--fg-muted)", fontFamily: "var(--font-mono)" }}>
          ← Blog
        </Link>
        <h1 style={{ fontSize: "1.85rem", margin: "1.5rem 0 0.5rem", fontWeight: 500, letterSpacing: "-0.025em" }}>
          {post.title}
        </h1>
        <div className="post-meta">
          {date?.slice(0, 10) ?? "Unpublished"}
          {post.is_backdated && post.original_written_date && (
            <> · originally written {post.original_written_date.slice(0, 10)}</>
          )}
        </div>
        {post.excerpt && (
          <p style={{ color: "var(--fg-muted)", fontSize: "1.05rem", lineHeight: 1.55, marginBottom: "2rem" }}>
            {post.excerpt}
          </p>
        )}
        <div className="post-body">
          {post.body ? (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <RichText data={post.body as any} />
          ) : (
            <p style={{ color: "var(--fg-muted)" }}>No body content yet.</p>
          )}
        </div>
      </article>
    </section>
  );
}
