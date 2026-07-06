"use client";

import { Table, THead, TBody, Tr, Th, Td } from "@protolabsai/ui/data";
import type { SpeedEntry } from "@/lib/lab/feed";

type SpeedTableProps = {
  /** Serialized entries: [hardwareLabel, SpeedEntry[]][] */
  speedData: [string, SpeedEntry[]][];
};

export function SpeedTable({ speedData }: SpeedTableProps) {
  // Collect all unique model names in order of first appearance
  const modelNames: string[] = [];
  const seen = new Set<string>();
  for (const [, entries] of speedData) {
    for (const e of entries) {
      if (!seen.has(e.model_name)) {
        seen.add(e.model_name);
        modelNames.push(e.model_name);
      }
    }
  }

  // Build a lookup: hardware → model_name → SpeedEntry | undefined
  const lookup = new Map<string, Map<string, SpeedEntry | undefined>>();
  for (const [hw, entries] of speedData) {
    const inner = new Map<string, SpeedEntry | undefined>();
    for (const e of entries) {
      inner.set(e.model_name, e);
    }
    lookup.set(hw, inner);
  }

  return (
    <>
      <p style={{ color: "var(--pl-color-fg-muted)", fontSize: 13, marginBottom: "0.75rem" }}>
        Speed numbers are hardware-specific — not comparable across rows.
        Single-stream throughput only; batch/concurrent measures are labeled separately.
      </p>
      <Table>
        <THead>
          <Tr>
            <Th>Hardware</Th>
            {modelNames.map((name) => (
              <Th key={name} style={{ fontFamily: "var(--pl-font-mono)", whiteSpace: "nowrap" }}>
                {name}
              </Th>
            ))}
          </Tr>
        </THead>
        <TBody>
          {speedData.map(([hw]) => {
            const row = lookup.get(hw);
            return (
              <Tr key={hw}>
                <Td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{hw}</Td>
                {modelNames.map((name) => {
                  const entry = row?.get(name);
                  const display =
                    typeof entry?.tokens_per_second === "number"
                      ? String(Math.round(entry.tokens_per_second))
                      : "—";
                  return (
                    <Td
                      key={name}
                      style={{
                        fontFamily: "var(--pl-font-mono)",
                        textAlign: "right",
                      }}
                    >
                      {display}
                    </Td>
                  );
                })}
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </>
  );
}
