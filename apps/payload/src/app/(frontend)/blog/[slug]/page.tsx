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
  // Try by slug first (more user-friendly).
  const bySlug = await payload.find({
    collection: "publications",
    where: { slug: { equals: slugOrId } },
    limit: 1,
  });
  if (bySlug.docs.length > 0) return bySlug.docs[0] as unknown as PublicationDetail;

  // Fall back to id.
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
  // Only render genuinely public posts on this surface — even by-id should
  // honor channel + pub_status.
  if (post.channel !== "blog" || post.pub_status !== "published") notFound();

  const date = post.published_date ?? post.scheduled_date;

  return (
    <section className="section">
      <article className="container-narrow">
        <Link href="/blog" style={{ fontSize: 13, color: "var(--fg-muted)" }}>
          ← Back to blog
        </Link>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.5rem)", margin: "1.5rem 0 0.75rem" }}>
          {post.title}
        </h1>
        <div className="post-meta">
          {date?.slice(0, 10) ?? "Unpublished"}
          {post.is_backdated && post.original_written_date && (
            <>
              {"  ·  "}
              <span>originally written {post.original_written_date.slice(0, 10)}</span>
            </>
          )}
        </div>
        {post.excerpt && (
          <p
            style={{
              color: "var(--fg-secondary)",
              fontSize: "1.15rem",
              lineHeight: 1.5,
              marginBottom: "2rem",
            }}
          >
            {post.excerpt}
          </p>
        )}
        <div className="post-body">
          {post.body ? (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <RichText data={post.body as any} />
          ) : (
            <p className="muted">This post has no body content yet.</p>
          )}
        </div>
      </article>
    </section>
  );
}
