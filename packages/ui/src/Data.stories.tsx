import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Badge, Button } from "./primitives";
import { Alert, Progress, ScrollArea, Spinner, StatusDot, TBody, THead, Table, Td, Th, Tr } from "./data";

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

// Shared header + body so the caption/source stories differ only by the caption.
function Rows() {
  return (
    <>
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
          <Tr key={r.agent}>
            <Td style={{ fontFamily: "var(--pl-font-mono)" }}>{r.agent}</Td>
            <Td>
              <Badge status={r.status}>{r.status}</Badge>
            </Td>
            <Td>{r.calls.toLocaleString()}</Td>
            <Td>{r.p95}</Td>
          </Tr>
        ))}
      </TBody>
    </>
  );
}

export const TableWithCaption: Story = {
  render: () => (
    <Table caption="Agent gateway — last 24h">
      <Rows />
    </Table>
  ),
};

export const TableWithSource: Story = {
  render: () => (
    <Table source="gateway.metrics, scraped 2026-10-11 09:00 UTC">
      <Rows />
    </Table>
  ),
};

export const TableLongSourceWraps: Story = {
  render: () => (
    <div style={{ maxWidth: 280 }}>
      <Table source="Aggregated from the gateway.metrics warehouse table (region us-east-1, 5-min rollups) joined against the agent registry snapshot taken at 2026-10-11T09:00:00Z; excludes synthetic health-check traffic.">
        <Rows />
      </Table>
    </div>
  ),
};

export const TableCaptionAndSource: Story = {
  render: () => (
    <Table caption="Agent gateway — last 24h" source="gateway.metrics, scraped 2026-10-11 09:00 UTC">
      <Rows />
    </Table>
  ),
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

export const Progresses: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 20, maxWidth: 360 }}>
      <Progress value={72} label="Indexing corpus" showValue />
      <Progress value={45} status="success" label="Upload" showValue />
      <Progress value={88} status="warning" label="Rate-limit budget" showValue />
      <Progress value={20} status="error" label="Failed shards" showValue />
      <Progress indeterminate label="Connecting…" />
    </div>
  ),
};

export const Alerts: Story = {
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(true);
      return (
        <div style={{ display: "grid", gap: 12, maxWidth: 520 }}>
          <Alert status="info" title="Heads up">main is protected — every change lands via PR, admins included.</Alert>
          <Alert status="success" title="Published">@protolabsai/ui@0.13.0 is live on npm.</Alert>
          <Alert status="warning" title="Rate limit near">88% of the hourly budget consumed.</Alert>
          <Alert
            status="error"
            title="Build failed"
            action={
              <Button size="sm" variant="ghost">
                Retry
              </Button>
            }
          >
            The deps stage copied the wrong node_modules.
          </Alert>
          {open && (
            <Alert status="neutral" title="Dismissible" onDismiss={() => setOpen(false)}>
              Tap the × to dismiss this one.
            </Alert>
          )}
        </div>
      );
    }
    return <Demo />;
  },
};
