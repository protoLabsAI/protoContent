import Link from "next/link";
import { getPayload } from "payload";
import config from "@payload-config";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { Lead } from "@protolabsai/ui/marketing";
import { Empty } from "@protolabsai/ui/primitives";
import { Table, THead, TBody, Tr, Th, Td, StatusDot } from "@protolabsai/ui/data";
import { QualityVramChart, type ChartPoint } from "./_components/QualityVramChart";

// DB-driven board — opt out of static prerender so a re-seed shows without an
// image rebuild (same rationale as the blog index).
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lab",
  description:
    "Models we serve on our own rig, measured. A standing leaderboard and the experiments behind it — every number traceable to the run and the command that made it.",
};

type ModelCard = {
  slug: string;
  name: string;
  tier: "daily-driver" | "candidate" | "parked";
  vram_gb?: number | null;
  notes?: string | null;
  flags?: { flag?: string | null }[] | null;
};
type Suite = { slug: string; name: string };
type Result = {
  result_id: string;
  model: ModelCard | string | number;
  suite: Suite | string | number;
  metric: string;
  value: number;
  unit?: string | null;
  run_url?: string | null;
  command?: string | null;
};

const slugOf = (rel: ModelCard | Suite | string | number): string =>
  typeof rel === "object" && rel !== null ? (rel as { slug: string }).slug : "";

function formatValue(value: number, unit?: string | null): string {
  if (unit === "percent") return `${value}%`;
  // Preserve the measured precision (the lab's whole pitch) — show up to 3
  // decimals, trimming trailing zeros: 0.741 → "0.741", 0.93 → "0.93", 1 → "1".
  return String(parseFloat(value.toFixed(3)));
}

// claw-eval is the headline column; pin it first, then the rest alphabetically.
function orderSuites(suites: Suite[]): Suite[] {
  return [...suites].sort((a, b) => {
    if (a.slug === "claw-eval") return -1;
    if (b.slug === "claw-eval") return 1;
    return a.name.localeCompare(b.name);
  });
}

const TIER_LABEL: Record<ModelCard["tier"], string> = {
  "daily-driver": "daily driver",
  candidate: "candidate",
  parked: "parked",
};

export default async function LabIndex() {
  let models: ModelCard[] = [];
  let suites: Suite[] = [];
  let results: Result[] = [];
  try {
    const payload = await getPayload({ config });
    const [m, s, r] = await Promise.all([
      payload.find({ collection: "model-cards", limit: 100, sort: "vram_gb", depth: 0 }),
      payload.find({ collection: "suites", limit: 100, depth: 0 }),
      payload.find({ collection: "benchmark-results", limit: 500, depth: 1 }),
    ]);
    models = m.docs as unknown as ModelCard[];
    suites = s.docs as unknown as Suite[];
    results = r.docs as unknown as Result[];
  } catch {
    // Empty state below.
  }

  // (modelSlug, suiteSlug) → result, for O(1) cell lookup.
  const cell = new Map<string, Result>();
  for (const res of results) cell.set(`${slugOf(res.model)}::${slugOf(res.suite)}`, res);

  const cols = orderSuites(suites);

  const chartPoints: ChartPoint[] = models
    .map((mdl) => {
      const claw = cell.get(`${mdl.slug}::claw-eval`);
      return claw && typeof mdl.vram_gb === "number"
        ? { slug: mdl.slug, name: mdl.name, vram_gb: mdl.vram_gb, score: claw.value, tier: mdl.tier }
        : null;
    })
    .filter((p): p is ChartPoint => p !== null);

  return (
    <Section>
      <Container>
        <Eyebrow>Lab</Eyebrow>
        <h1>What we run, measured</h1>
        <Lead style={{ marginTop: "1rem" }}>
          Models we serve on our own rig — 2× Blackwell, vLLM 0.22.1. Single-trial, thinking on,
          graded by a local judge. Every cell links to the run that produced it and the command that
          reproduces it.
        </Lead>

        {models.length === 0 ? (
          <Empty>No results seeded yet.</Empty>
        ) : (
          <>
            {chartPoints.length > 0 && (
              <div style={{ marginTop: "2.5rem" }}>
                <h2>Quality vs VRAM</h2>
                <p style={{ color: "var(--pl-color-fg-muted)" }}>
                  claw-eval score against measured VRAM. A big model at a low bit-rate can sit above a
                  small model at full precision — size is not destiny.
                </p>
                <QualityVramChart points={chartPoints} />
              </div>
            )}

            <div style={{ marginTop: "2.5rem", overflowX: "auto" }}>
              <h2>Standing board</h2>
              <Table>
                <THead>
                  <Tr>
                    <Th>Model</Th>
                    {cols.map((s) => (
                      <Th key={s.slug}>{s.name}</Th>
                    ))}
                    <Th>VRAM</Th>
                    <Th>Tier</Th>
                  </Tr>
                </THead>
                <TBody>
                  {models.map((mdl) => (
                    <Tr key={mdl.slug}>
                      <Td>
                        <strong>{mdl.name}</strong>
                        {mdl.notes && (
                          <div style={{ color: "var(--pl-color-fg-muted)", fontSize: 13 }}>{mdl.notes}</div>
                        )}
                      </Td>
                      {cols.map((s) => {
                        const res = cell.get(`${mdl.slug}::${s.slug}`);
                        if (!res) return <Td key={s.slug} style={{ color: "var(--pl-color-fg-subtle)" }}>—</Td>;
                        const warn = s.slug === "safety" && res.value < 0.5;
                        const text = formatValue(res.value, res.unit);
                        return (
                          <Td key={s.slug}>
                            {res.run_url ? (
                              <a href={res.run_url} title={res.command ?? undefined} target="_blank" rel="noreferrer noopener">
                                {text}
                              </a>
                            ) : (
                              <span title={res.command ?? undefined}>{text}</span>
                            )}
                            {warn && <StatusDot status="warning" label="" />}
                          </Td>
                        );
                      })}
                      <Td>{typeof mdl.vram_gb === "number" ? `${mdl.vram_gb} GB` : "—"}</Td>
                      <Td style={{ color: "var(--pl-color-fg-muted)" }}>{TIER_LABEL[mdl.tier]}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
              <p style={{ color: "var(--pl-color-fg-muted)", fontSize: 13, marginTop: "0.75rem" }}>
                Every cell → the run and the command. <Link href="/lab/experiments/low-bit-big-vs-full-precision-small">Read the experiment behind the chart →</Link>
              </p>
            </div>
          </>
        )}
      </Container>
    </Section>
  );
}
