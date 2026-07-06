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
  try {
    ({ models, suites, results } = await getLabData());
    speedData = await getSpeedData();
  } catch (e) {
    console.error("lab/page: getLabData/getSpeedData threw", e);
  }

  // (modelSlug, suiteSlug) → result, for O(1) cell lookup.
  // LabResult.model and LabResult.suite are plain strings (not Payload
  // relations), so no slugOf helper is needed.
  const cell = new Map<string, LabResult>();
  for (const res of results) cell.set(`${res.model}::${res.suite}`, res);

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

        {models.length === 0 ? (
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
