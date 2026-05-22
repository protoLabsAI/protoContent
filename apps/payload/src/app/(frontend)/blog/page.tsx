import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";

export const metadata = {
  title: "Blog",
  description:
    "Breakdowns of what we build, the patterns we steal, and the patterns we wish someone would steal from us.",
};

type Publication = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  scheduled_date?: string | null;
  published_date?: string | null;
  original_written_date?: string | null;
  is_backdated?: boolean | null;
};

export default async function BlogIndex() {
  let posts: Publication[] = [];
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "publications",
      where: {
        and: [
          { channel: { equals: "blog" } },
          { pub_status: { equals: "published" } },
        ],
      },
      sort: "-published_date",
      limit: 50,
    });
    posts = result.docs as unknown as Publication[];
  } catch {
    posts = [];
  }

  return (
    <section className="section">
      <div className="container">
        <div className="eyebrow">Blog</div>
        <h1>Breakdowns</h1>
        <p className="section-intro" style={{ marginTop: "1rem" }}>
          What we built, what broke, what we changed.
        </p>

        {posts.length === 0 ? (
          <div className="empty">No posts yet.</div>
        ) : (
          <div className="post-list">
            {posts.map((p) => (
              <Link
                key={p.id}
                href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                className="post-list-item"
              >
                <div className="post-meta">
                  {(p.published_date ?? p.scheduled_date)?.slice(0, 10) ?? "—"}
                  {p.is_backdated && p.original_written_date && (
                    <> · originally written {p.original_written_date.slice(0, 10)}</>
                  )}
                </div>
                <div className="post-title">{p.title}</div>
                {p.excerpt && <div className="post-excerpt">{p.excerpt}</div>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
