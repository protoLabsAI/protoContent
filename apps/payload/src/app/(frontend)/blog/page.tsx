import { getPayload } from "payload";
import config from "@payload-config";
import { Empty, Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { PostItem, PostList, SectionIntro } from "@protolabsai/ui/marketing";

// DB-driven listing — opt out of static prerender (same as the homepage). Otherwise
// Next freezes the `payload.find()` result at build time, so a post published/seeded
// after the image build never appears and the index shows "No posts yet."
export const dynamic = "force-dynamic";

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
    <Section>
      <Container>
        <Eyebrow>Blog</Eyebrow>
        <h1>Breakdowns</h1>
        <SectionIntro style={{ marginTop: "1rem" }}>
          What we built, what broke, what we changed.
        </SectionIntro>

        {posts.length === 0 ? (
          <Empty>No posts yet.</Empty>
        ) : (
          <PostList>
            {posts.map((p) => (
              <PostItem
                key={p.id}
                href={p.slug ? `/blog/${p.slug}` : `/blog/${p.id}`}
                meta={
                  <>
                    {(p.published_date ?? p.scheduled_date)?.slice(0, 10) ?? "—"}
                    {p.is_backdated && p.original_written_date && (
                      <> · originally written {p.original_written_date.slice(0, 10)}</>
                    )}
                  </>
                }
                title={p.title}
                excerpt={p.excerpt ?? undefined}
              />
            ))}
          </PostList>
        )}
      </Container>
    </Section>
  );
}
