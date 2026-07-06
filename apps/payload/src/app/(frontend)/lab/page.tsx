import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { Lead } from "@protolabsai/ui/marketing";
import { Empty } from "@protolabsai/ui/primitives";
import { getLabData, getSpeedData, type LabModel, type LabSuite, type LabResult, type SpeedRow } from "@/lib/lab/feed";
import { LabBoardWithCompare } from "./_components/LabBoardWithCompare";
import { SpeedTable } from "./_components/SpeedTable";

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
            {/* TODO(#394.3 + protoLab#14): Re-enable QualityVramChart once the HF dataset
                carries a reliable vram_gb field per row. */}
            <div
              style={{
                marginTop: "2.5rem",
                padding: "1.5rem",
                borderRadius: "var(--pl-radius-sm)",
                backgroundColor: "var(--pl-color-bg-subtle)",
                color: "var(--pl-color-fg-subtle)",
                fontSize: 14,
                textAlign: "center",
              }}
            >
              VRAM data pending — dataset enrichment in progress (protoLab#14)
            </div>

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
