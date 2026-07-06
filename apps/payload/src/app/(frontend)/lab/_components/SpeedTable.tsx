"use client";

import { Table, THead, TBody, Tr, Th, Td } from "@protolabsai/ui/data";
import { Empty } from "@protolabsai/ui/primitives";
import type { SpeedRow } from "@/lib/lab/feed";

type SpeedTableProps = {
  rows: SpeedRow[];
};

export function SpeedTable({ rows }: SpeedTableProps) {
  if (rows.length === 0) return <Empty>No speed data yet.</Empty>;

  return (
    <Table>
      <THead>
        <Tr>
          <Th>Model</Th>
          <Th>Quant</Th>
          <Th>TTFT p50 ms</Th>
          <Th>TPOT p50 ms</Th>
          <Th>Goodput tok/s</Th>
          <Th>Concurrency</Th>
          <Th>Hardware</Th>
          <Th>Engine</Th>
        </Tr>
      </THead>
      <TBody>
        {rows.map((row, i) => (
          <Tr key={`${row.model}-${row.quant ?? "fp16"}-${i}`}>
            <Td><strong>{row.model.split("/").pop()}</strong></Td>
            <Td style={{ color: "var(--pl-color-fg-muted)" }}>{row.quant ?? "—"}</Td>
            <Td>{row.ttft_p50_ms != null ? Math.round(row.ttft_p50_ms) : "—"}</Td>
            <Td>{row.tpot_p50_ms != null ? Math.round(row.tpot_p50_ms) : "—"}</Td>
            <Td>{row.goodput != null ? row.goodput.toFixed(1) : "—"}</Td>
            <Td>{row.concurrency ?? "—"}</Td>
            <Td style={{ color: "var(--pl-color-fg-muted)" }}>{row.hardware ?? "—"}</Td>
            <Td style={{ color: "var(--pl-color-fg-muted)" }}>{row.engine ?? "—"}</Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  );
}
