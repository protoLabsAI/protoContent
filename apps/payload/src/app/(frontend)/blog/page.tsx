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
      <div className="container-narrow">
        <div className="eyebrow">Blog</div>
        <h1 style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.5rem)", marginBottom: "0.75rem" }}>
          Breakdowns
        </h1>
        <p style={{ color: "var(--fg-secondary)", marginBottom: "3rem" }}>
          What we built, what broke, what we changed. Long-form notes from practitioners to
          practitioners — see the audience filter in the foundation if you&apos;re curious why
          there are no &quot;intro to AI&quot; pieces here.
        </p>

        {posts.length === 0 ? (
          <div className="placeholder">
            No posts yet. The pipeline is live; the inventory is being absorbed.
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            {posts.map((p) => (
              <Link
                key={p.id}
                href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                className="card-link"
              >
                <article className="card">
                  <div className="card-meta">
                    {(p.published_date ?? p.scheduled_date)?.slice(0, 10) ?? "—"}
                    {p.is_backdated && p.original_written_date && (
                      <>
                        {"  ·  "}
                        <span className="muted">
                          originally written {p.original_written_date.slice(0, 10)}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="card-title">{p.title}</h2>
                  {p.excerpt && <p className="card-body">{p.excerpt}</p>}
                </article>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
