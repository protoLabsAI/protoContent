"use client";

import { Table, THead, TBody, Tr, Th, Td } from "@protolabsai/ui/data";
import { Empty } from "@protolabsai/ui/primitives";
import type { SpeedData } from "@/lib/lab/feed";

type SpeedTableProps = {
  speedData: SpeedData;
};

export function SpeedTable({ speedData }: SpeedTableProps) {
  const { hardwareGroups, modelSlugs } = speedData;

  if (hardwareGroups.length === 0) {
    return <Empty>No speed benchmarks seeded yet.</Empty>;
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <div
        style={{
          marginBottom: "0.75rem",
          fontSize: 13,
          color: "var(--pl-color-fg-muted)",
        }}
      >
        Single-stream tokens/sec. Measured per hardware/engine — numbers are{" "}
        <strong>not comparable across rows</strong>. Each row reflects its own
        hardware, quant, and engine combination.
      </div>
      <Table>
        <THead>
          <Tr>
            <Th style={{ whiteSpace: "nowrap" }}>Hardware</Th>
            {modelSlugs.map((slug) => {
              // Find the name for this slug from any group that has it
              const name = hardwareGroups
                .flatMap((g) => g.models)
                .find((m) => m.slug === slug)?.name ?? slug;
              return (
                <Th
                  key={slug}
                  style={{
                    fontFamily: "var(--pl-font-mono)",
                    textAlign: "right",
                    whiteSpace: "nowrap",
                  }}
                >
                  {name}
                </Th>
              );
            })}
          </Tr>
        </THead>
        <TBody>
          {hardwareGroups.map((group, i) => {
            const hardwareLabel = group.engine
              ? `${group.hardware} · ${group.engine}`
              : group.hardware;
            return (
              <Tr key={`${group.hardware}-${group.engine ?? "none"}-${i}`}>
                <Td style={{ whiteSpace: "nowrap" }}>
                  <strong>{hardwareLabel}</strong>
                </Td>
                {modelSlugs.map((slug) => {
                  const model = group.models.find((m) => m.slug === slug);
                  if (!model) {
                    return (
                      <Td
                        key={slug}
                        style={{
                          fontFamily: "var(--pl-font-mono)",
                          textAlign: "right",
                          color: "var(--pl-color-fg-subtle)",
                        }}
                      >
                        —
                      </Td>
                    );
                  }
                  return (
                    <Td
                      key={slug}
                      style={{
                        fontFamily: "var(--pl-font-mono)",
                        textAlign: "right",
                      }}
                    >
                      {model.value.toFixed(1)} tok/s
                    </Td>
                  );
                })}
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
