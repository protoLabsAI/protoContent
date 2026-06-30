import { notFound } from "next/navigation";
import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Section } from "@protolabsai/ui/layout";
import { Lead, Prose } from "@protolabsai/ui/marketing";
import { MarkdownBody } from "../../../_components/MarkdownBody";

// DB-driven — opt out of static prerender so a re-seed shows without a rebuild.
export const dynamic = "force-dynamic";

type Publication = { slug?: string | null; channel?: string | null; pub_status?: string | null; title?: string | null };
type Experiment = {
  slug: string;
  title: string;
  status: "running" | "done" | "parked" | "inconclusive";
  question: string;
  method: string;
  result_summary: string;
  what_didnt_work?: string | null;
  reproduce_cmd?: string | null;
  repo_url?: string | null;
  related_publication?: Publication | string | number | null;
  hero_metric?: { label?: string | null; value?: string | null } | null;
};

const STATUS_LABEL: Record<Experiment["status"], string> = {
  running: "Running",
  done: "Done",
  parked: "Parked",
  inconclusive: "Inconclusive",
};

async function fetchExperiment(slug: string): Promise<Experiment | null> {
  try {
    const payload = await getPayload({ config });
    const res = await payload.find({
      collection: "experiments",
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    });
    return (res.docs[0] as unknown as Experiment) ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exp = await fetchExperiment(slug);
  if (!exp) return { title: "Experiment" };
  return { title: exp.title, description: exp.question };
}

function pubLink(rel: Experiment["related_publication"]): { href: string; title: string } | null {
  if (!rel || typeof rel !== "object") return null;
  const p = rel as Publication;
  if (p.channel === "blog" && p.pub_status === "published" && p.slug) {
    return { href: `/blog/${p.slug}`, title: p.title ?? "Read the write-up" };
  }
  return null;
}

export default async function ExperimentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exp = await fetchExperiment(slug);
  if (!exp) notFound();

  const writeup = pubLink(exp.related_publication);

  return (
    <Section>
      <article style={{ maxWidth: "48rem", margin: "0 auto" }}>
        <Eyebrow>Experiment · {STATUS_LABEL[exp.status]}</Eyebrow>
        <h1>{exp.title}</h1>

        {exp.hero_metric?.value && (
          <div style={{ marginTop: "1rem", display: "flex", alignItems: "baseline", gap: "0.75rem" }}>
            <span style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--pl-color-accent)" }}>
              {exp.hero_metric.value}
            </span>
            {exp.hero_metric.label && (
              <span style={{ color: "var(--pl-color-fg-muted)" }}>{exp.hero_metric.label}</span>
            )}
          </div>
        )}

        <Lead style={{ marginTop: "1.5rem" }}>{exp.question}</Lead>

        <Prose style={{ marginTop: "2rem" }}>
          <h2>Method</h2>
          <MarkdownBody>{exp.method}</MarkdownBody>

          <h2>Result</h2>
          <MarkdownBody>{exp.result_summary}</MarkdownBody>

          {exp.what_didnt_work && (
            <>
              <h2>What didn&apos;t work</h2>
              <MarkdownBody>{exp.what_didnt_work}</MarkdownBody>
            </>
          )}
        </Prose>

        {exp.reproduce_cmd && (
          <div style={{ marginTop: "2rem" }}>
            <h2>Reproduce</h2>
            <pre
              style={{
                background: "var(--pl-color-bg-inset)",
                border: "1px solid var(--pl-color-border)",
                borderRadius: 8,
                padding: "1rem",
                overflowX: "auto",
                fontSize: 13,
              }}
            >
              <code>{exp.reproduce_cmd}</code>
            </pre>
          </div>
        )}

        <footer style={{ marginTop: "2.5rem", display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
          {writeup && <Link href={writeup.href}>Read the write-up: {writeup.title} →</Link>}
          {exp.repo_url && (
            <a href={exp.repo_url} target="_blank" rel="noreferrer noopener">
              Code + data →
            </a>
          )}
          <Link href="/lab">← Back to the board</Link>
        </footer>
      </article>
    </Section>
  );
}
