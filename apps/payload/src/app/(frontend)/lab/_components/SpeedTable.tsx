"use client";

import { Table, THead, TBody, Tr, Th, Td } from "@protolabsai/ui/data";
import { Empty } from "@protolabsai/ui/primitives";
import type { SpeedRow } from "@/lib/lab/feed";

const mono = { fontFamily: "var(--pl-font-mono)" };

export function SpeedTable({ data }: { data: SpeedRow[] }) {
  if (data.length === 0) {
    return <Empty>No speed benchmarks yet.</Empty>;
  }

  return (
    <Table>
      <THead>
        <Tr>
          <Th>Model</Th>
          <Th>Quant</Th>
          <Th>TTFT (p50 ms)</Th>
          <Th>TPOT (p50 ms)</Th>
          <Th>Goodput (tok/s)</Th>
          <Th>Concurrency</Th>
          <Th>Hardware</Th>
          <Th>Engine</Th>
        </Tr>
      </THead>
      <TBody>
        {data.map((row, i) => (
          <Tr key={i}>
            <Td>{row.modelName}</Td>
            <Td>{row.quant ?? "—"}</Td>
            <Td style={mono}>{row.ttft_p50_ms != null ? `${Math.round(row.ttft_p50_ms)} ms` : "—"}</Td>
            <Td style={mono}>{row.tpot_p50_ms != null ? `${Math.round(row.tpot_p50_ms)} ms` : "—"}</Td>
            <Td style={mono}>{row.goodput != null ? `${row.goodput.toFixed(1)} tok/s` : "—"}</Td>
            <Td style={mono}>{row.concurrency ?? "—"}</Td>
            <Td>{row.hardware ?? "—"}</Td>
            <Td>{row.engine ?? "—"}</Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  );
}
