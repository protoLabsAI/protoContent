import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { Lead } from "@protolabsai/ui/marketing";
import { Empty } from "@protolabsai/ui/primitives";
import { getLabData, getSpeedData, type LabModel, type LabSuite, type LabResult, type SpeedRow } from "@/lib/lab/feed";
import { LabBoardWithCompare } from "./_components/LabBoardWithCompare";
import { SpeedTable } from "./_components/SpeedTable";
import { QualityVramChart, type ChartPoint } from "./_components/QualityVramChart";

// HF-feed-driven board — opt out of static prerender so a re-seed shows without
// an image rebuild.
export const revalidate = 900;

export const metadata = {
  title: "Lab",
  description:
    "Models we serve on our own rig, measured. A standing leaderboard and the experiments behind it — every number traceable to the run and the command that made it.",
};

// claw-eval is the headline column; pin it first, then the rest alphabetically.
function orderSuites(suites: LabSuite[]): LabSuite[] {
  return [...suites].sort((a, b) => {
    if (a.slug === "claw-eval") return -1;
    if (b.slug === "claw-eval") return 1;
    return a.name.localeCompare(b.name);
  });
}

// protoLab (the heavy rig) first, then ava; within a node, daily drivers
// first, then by VRAM.
const TIER_RANK: Record<LabModel["tier"], number> = { "daily-driver": 0, candidate: 1, parked: 2 };
function orderModels(models: LabModel[]): LabModel[] {
  return [...models].sort((a, b) => {
    if (a.node !== b.node) return a.node === "protolab" ? -1 : 1;
    if (a.tier !== b.tier) return TIER_RANK[a.tier] - TIER_RANK[b.tier];
    return (a.vram_gb ?? 0) - (b.vram_gb ?? 0);
  });
}

export default async function LabIndex() {
  let models: LabModel[] = [];
  let suites: LabSuite[] = [];
  let results: LabResult[] = [];
  let speedData: SpeedRow[] = [];
  // Distinguish a fetch/parse FAILURE from a genuinely-empty dataset — otherwise a
  // transient upstream error renders identically to "nothing seeded yet" and masks
  // the outage.
  let loadError = false;
  try {
    ({ models, suites, results } = await getLabData());
    speedData = await getSpeedData();
  } catch (e) {
    loadError = true;
    console.error("lab/page: getLabData/getSpeedData threw", e);
  }

  // (modelSlug, suiteSlug) → result, for O(1) cell lookup.
  // LabResult.model and LabResult.suite are plain strings (not Payload
  // relations), so no slugOf helper is needed.
  //
  // A cell can legitimately hold more than one result — a different judge/harness,
  // or a different metric when a suite emits more than one number. Group them all,
  // then pick ONE to display by a DETERMINISTIC order (never seed/query order): grader
  // authority first, then result_id (which already encodes metric::judge::harness) as a
  // stable tiebreak. `console.warn` on any multi-variant cell so the collapse is never
  // silent — this is the 399.5b data-loss fix. Surfacing every variant in the cell UI /
  // CompareModal is the render-layer follow-up that belongs on PR #421.
  const cellVariants = new Map<string, LabResult[]>();
  for (const res of results) {
    const key = `${res.model}::${res.suite}`;
    const arr = cellVariants.get(key);
    if (arr) arr.push(res);
    else cellVariants.set(key, [res]);
  }
  const JUDGE_RANK: Record<string, number> = { human: 0, claude: 1, "exact-match": 2, local: 3 };
  const rankJudge = (r: LabResult): number => JUDGE_RANK[(r.judge ?? "").toLowerCase()] ?? 99;
  const cell = new Map<string, LabResult>();
  for (const [key, arr] of cellVariants) {
    if (arr.length > 1) {
      console.warn(
        `[lab] cell '${key}' has ${arr.length} variants (${arr
          .map((v) => v.judge ?? v.metric)
          .join(", ")}) — displaying one deterministically`,
      );
    }
    const canonical = [...arr].sort(
      (a, b) => rankJudge(a) - rankJudge(b) || a.result_id.localeCompare(b.result_id),
    )[0];
    cell.set(key, canonical);
  }

  const orderedSuites = orderSuites(suites);

  const orderedModels = orderModels(models);

  // Quality-vs-VRAM scatter (#368): claw-eval score (Y) against the model's
  // published weight-file size (X). vram_gb now rides the HF feed per row
  // (protoLab#14); models still missing it (rows predating the backfill) drop
  // out — the chart itself also filters non-finite points.
  const chartPoints: ChartPoint[] = orderedModels
    .map((mdl): ChartPoint | null => {
      const claw = cell.get(`${mdl.slug}::claw-eval`);
      return claw && typeof mdl.vram_gb === "number"
        ? { slug: mdl.slug, name: mdl.name, vram_gb: mdl.vram_gb, score: claw.value, tier: mdl.tier, node: mdl.node }
        : null;
    })
    .filter((p): p is ChartPoint => p !== null);

  return (
    <Section>
      <Container>
        <Eyebrow>Lab</Eyebrow>
        <h1>What we run, measured</h1>
        <Lead style={{ marginTop: "1rem" }}>
          Models we serve on our own hardware — two nodes: <strong>protoLab</strong> (2× Blackwell,
          vLLM/FP8) and <strong>ava</strong> (one A6000, llama.cpp/GGUF). Every cell links to the run
          that produced it and the command that reproduces it. Numbers are comparable within a node,
          not across — different engines, quants, and judges.
        </Lead>

        {loadError ? (
          <Empty>Couldn’t load lab data right now — please try again shortly.</Empty>
        ) : models.length === 0 ? (
          <Empty>No results seeded yet.</Empty>
        ) : (
          <>
            {chartPoints.length > 0 && (
              <figure style={{ marginTop: "2.5rem", margin: "2.5rem 0 0" }}>
                <QualityVramChart points={chartPoints} />
                <figcaption style={{ color: "var(--pl-color-fg-muted)", fontSize: 13, marginTop: "0.75rem" }}>
                  claw-eval score against published weight-file size. Size is not destiny — a smaller
                  quant can hold its quality. VRAM (X) is the download you load; comparable within a
                  node, not across.
                </figcaption>
              </figure>
            )}

            <div style={{ marginTop: "2.5rem", overflowX: "auto" }}>
              <h2>Standing board</h2>
              <LabBoardWithCompare
                models={orderedModels}
                suites={orderedSuites}
                cellEntries={Array.from(cell.entries())}
                modelNames={new Map(orderedModels.map((m) => [m.slug, m.name]))}
              />
              <p style={{ color: "var(--pl-color-fg-muted)", fontSize: 13, marginTop: "0.75rem" }}>
                Every cell → the run and the command. <Link href="/lab/experiments/iq2-quant-holds-on-a6000">Read the experiment behind the chart →</Link>
              </p>
            </div>

            <section>
              <h2>Speed benchmarks</h2>
              <SpeedTable data={speedData} />
            </section>
          </>
        )}
      </Container>
    </Section>
  );
}
