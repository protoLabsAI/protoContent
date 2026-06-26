import { getPayload } from "payload";
import config from "@payload-config";
import { Empty, Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { PostItem, PostList, SectionIntro } from "@protolabsai/ui/marketing";

// DB-driven listing — opt out of static prerender (same as the blog index) so a
// guide published/seeded after the image build shows without a rebuild.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Learn",
  description:
    "Hands-on guides for building agent-ready systems. The patterns are free to steal; the deep ones become courses.",
};

type Tutorial = {
  id: string | number;
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  difficulty?: string | null;
  est_time?: string | null;
  series?: string | null;
  order?: number | null;
  access?: string | null;
};

function metaLine(t: Tutorial) {
  const bits = [t.difficulty, t.est_time, t.access === "paid" ? "paid" : null].filter(Boolean);
  return bits.join(" · ") || "Guide";
}

export default async function LearnIndex() {
  let guides: Tutorial[] = [];
  try {
    const payload = await getPayload({ config });
    const result = await payload.find({
      collection: "tutorials",
      where: { pub_status: { equals: "published" } },
      sort: ["series", "order", "title"],
      limit: 100,
    });
    guides = result.docs as unknown as Tutorial[];
  } catch {
    guides = [];
  }

  return (
    <Section>
      <Container>
        <Eyebrow>Learn</Eyebrow>
        <h1>Build it yourself</h1>
        <SectionIntro style={{ marginTop: "1rem" }}>
          Step-by-step guides for the patterns we run. Free to follow; the deep ones become courses.
        </SectionIntro>

        {guides.length === 0 ? (
          <Empty>No guides yet.</Empty>
        ) : (
          <PostList>
            {guides.map((t) => (
              <PostItem
                key={t.id}
                href={t.slug ? `/learn/${t.slug}` : `/learn/${t.id}`}
                meta={metaLine(t)}
                title={t.title}
                excerpt={t.excerpt ?? undefined}
              />
            ))}
          </PostList>
        )}
      </Container>
    </Section>
  );
}
