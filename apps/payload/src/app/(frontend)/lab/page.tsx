import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { Lead } from "@protolabsai/ui/marketing";
import { Empty } from "@protolabsai/ui/primitives";
import { Table, THead, TBody, Tr, Th, Td, StatusDot } from "@protolabsai/ui/data";
import { getLabData, type LabModel, type LabSuite, type LabResult } from "@/lib/lab/feed";

// HF-feed-driven board — opt out of static prerender so a re-seed shows without
// an image rebuild.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lab",
  description:
    "Models we serve on our own rig, measured. A standing leaderboard and the experiments behind it — every number traceable to the run and the command that made it.",
};

function formatValue(value: number, unit?: string | null): string {
  if (unit === "percent") return `${value}%`;
  // Preserve the measured precision (the lab's whole pitch) — show up to 3
  // decimals, trimming trailing zeros: 0.741 → "0.741", 0.93 → "0.93", 1 → "1".
  return String(parseFloat(value.toFixed(3)));
}

// claw-eval is the headline column; pin it first, then the rest alphabetically.
function orderSuites(suites: LabSuite[]): LabSuite[] {
  return [...suites].sort((a, b) => {
    if (a.slug === "claw-eval") return -1;
    if (b.slug === "claw-eval") return 1;
    return a.name.localeCompare(b.name);
  });
}

const TIER_LABEL: Record<LabModel["tier"], string> = {
  "daily-driver": "daily driver",
  candidate: "candidate",
  parked: "parked",
};

const NODE_LABEL: Record<LabModel["node"], string> = {
  ava: "ava · A6000",
  protolab: "protoLab · Blackwell",
};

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
  const { models, suites, results } = await getLabData();

  // (modelSlug, suiteSlug) → result, for O(1) cell lookup.
  // LabResult.model and LabResult.suite are plain strings (not Payload
  // relations), so no slugOf helper is needed.
  const cell = new Map<string, LabResult>();
  for (const res of results) cell.set(`${res.model}::${res.suite}`, res);

  const cols = orderSuites(suites);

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
              <Table>
                <THead>
                  <Tr>
                    <Th>Model</Th>
                    <Th>Node</Th>
                    {cols.map((s) => (
                      <Th key={s.slug}>{s.name}</Th>
                    ))}
                    <Th>VRAM</Th>
                    <Th>Tier</Th>
                  </Tr>
                </THead>
                <TBody>
                  {orderedModels.map((mdl) => (
                    <Tr key={mdl.slug}>
                      <Td>
                        <strong>{mdl.name}</strong>
                        {mdl.notes && (
                          <div style={{ color: "var(--pl-color-fg-muted)", fontSize: 13 }}>{mdl.notes}</div>
                        )}
                      </Td>
                      <Td style={{ whiteSpace: "nowrap", color: "var(--pl-color-fg-muted)" }}>{NODE_LABEL[mdl.node]}</Td>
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
                Every cell → the run and the command. <Link href="/lab/experiments/iq2-quant-holds-on-a6000">Read the experiment behind the chart →</Link>
              </p>
            </div>
          </>
        )}
      </Container>
    </Section>
  );
}
