import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Badge } from "./primitives";
import { ScrollArea, Spinner, StatusDot, TBody, THead, Table, Td, Th, Tr } from "./data";

const meta: Meta = { title: "Components/Data" };
export default meta;
type Story = StoryObj;

const ROWS = [
  { agent: "streaming-router", status: "success", calls: 1284, p95: "180ms" },
  { agent: "voice-intake", status: "warning", calls: 642, p95: "910ms" },
  { agent: "polyglot-bridge", status: "error", calls: 17, p95: "—" },
  { agent: "corpus-indexer", status: "info", calls: 3021, p95: "44ms" },
] as const;

export const DataTable: Story = {
  render: () => {
    function Demo() {
      const [selected, setSelected] = useState("streaming-router");
      return (
        <Table>
          <THead>
            <Tr>
              <Th>agent</Th>
              <Th>status</Th>
              <Th>calls</Th>
              <Th>p95</Th>
            </Tr>
          </THead>
          <TBody>
            {ROWS.map((r) => (
              <Tr key={r.agent} selected={r.agent === selected} onClick={() => setSelected(r.agent)}>
                <Td style={{ fontFamily: "var(--pl-font-mono)" }}>{r.agent}</Td>
                <Td>
                  <Badge status={r.status}>{r.status}</Badge>
                </Td>
                <Td>{r.calls.toLocaleString()}</Td>
                <Td>{r.p95}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      );
    }
    return <Demo />;
  },
};

export const StatusDots: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 12 }}>
      <StatusDot status="success" pulse label="connected" />
      <StatusDot status="warning" label="degraded" />
      <StatusDot status="error" pulse label="offline" />
      <StatusDot status="info" label="review" />
      <StatusDot label="idle" />
    </div>
  ),
};

export const Spinners: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
      <Spinner size={12} />
      <Spinner size={16} />
      <Spinner size={24} />
      <Spinner size={32} />
    </div>
  ),
};

export const Scroll: Story = {
  render: () => (
    <ScrollArea style={{ height: 160, maxWidth: 360, border: "1px solid var(--pl-color-border)", borderRadius: 4, padding: 12 }}>
      <div style={{ display: "grid", gap: 8 }}>
        {Array.from({ length: 24 }, (_, i) => (
          <div key={i} style={{ fontFamily: "var(--pl-font-mono)", fontSize: 12, color: "var(--pl-color-fg-muted)" }}>
            event #{i + 1} — dispatched
          </div>
        ))}
      </div>
    </ScrollArea>
  ),
};
