import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Badge, Button } from "./primitives";
import { Grid as LayoutGrid } from "./layout";
import {
  Alert,
  ImageThumb,
  Progress,
  ScrollArea,
  Spinner,
  StatusDot,
  TBody,
  THead,
  Table,
  Td,
  Th,
  ThumbnailStrip,
  Tr,
} from "./data";
import type { ThumbnailStripItem } from "./data";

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

/* ── ImageThumb + ThumbnailStrip ─────────────────────────────────────────────── */

// Tiny inline SVG "frames" — image CONTENT only, never a remote URL. Tone comes
// from fill-opacity over the default fill (the viewBox numbers are image geometry,
// not layout), so the stories themselves carry no colour literals; the tile chrome
// (background, rings, radius, spacing) is all token-driven in the component CSS.
const frame = (seed: number) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
      '<rect width="48" height="48" fill-opacity="0.05"/>' +
      `<circle cx="${14 + (seed % 3) * 10}" cy="16" r="${5 + (seed % 3) * 2}" fill-opacity="0.3"/>` +
      `<rect x="6" y="30" width="${12 + (seed % 4) * 7}" height="4" rx="2" fill-opacity="0.22"/>` +
      `<rect x="6" y="38" width="${8 + (seed % 3) * 9}" height="4" rx="2" fill-opacity="0.15"/>` +
      "</svg>",
  );

// Accessible names follow the "op · time" pattern consumers pass down.
const STRIP_ITEMS: ThumbnailStripItem[] = [
  { id: "s1", alt: "upload · 14:00", src: frame(0) },
  { id: "s2", alt: "edit · 14:02", src: frame(1) },
  { id: "s3", alt: "recolor · 14:05", src: frame(2) },
  { id: "s4", alt: "upscale · 14:09", src: frame(3) },
  { id: "s5", alt: "export · 14:12", src: frame(4) },
];

/** Horizontal filmstrip — five frames, connectors, controlled selection. */
export const Strip: Story = {
  render: () => {
    function Demo() {
      const [value, setValue] = useState("s3");
      return (
        <ThumbnailStrip
          ariaLabel="Edit history"
          items={STRIP_ITEMS}
          value={value}
          onValueChange={setValue}
          connectors
        />
      );
    }
    return <Demo />;
  },
};

/** A single frame that forked downstream — `branches={2}` adds the chip and folds
 *  the count into the tile's accessible name. */
export const StripWithBranch: Story = {
  render: () => {
    function Demo() {
      const [value, setValue] = useState("fork");
      return (
        <ThumbnailStrip
          ariaLabel="Branch point"
          items={[{ id: "fork", alt: "fork · 15:30", src: frame(2), branches: 2 }]}
          value={value}
          onValueChange={setValue}
        />
      );
    }
    return <Demo />;
  },
};

const GRID_ITEMS = [
  { id: "g1", alt: "render · 09:01", src: frame(0) },
  { id: "g2", alt: "render · 09:03", src: frame(1) },
  { id: "g3", alt: "render · 09:05", src: frame(2) },
  { id: "g4", alt: "render · 09:07", src: frame(3) },
  { id: "g5", alt: "render · 09:09", src: frame(4) },
  { id: "g6", alt: "render · 09:11", src: frame(5) },
];

/** Standalone ImageThumbs in an auto-fill `Grid` (md) — each tile is an
 *  `aria-pressed` toggle; click to add/remove it from the selection. */
export const Grid: Story = {
  render: () => {
    function Demo() {
      const [picked, setPicked] = useState<string[]>(["g2"]);
      const toggle = (id: string) =>
        setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
      return (
        <LayoutGrid min="6rem" gap="md">
          {GRID_ITEMS.map((it) => (
            <ImageThumb
              key={it.id}
              size="md"
              alt={it.alt}
              src={it.src}
              selected={picked.includes(it.id)}
              onSelect={() => toggle(it.id)}
            />
          ))}
        </LayoutGrid>
      );
    }
    return <Demo />;
  },
};

/** The transient tile states side by side: one still generating (Spinner +
 *  aria-busy), one pruned to its placeholder, and one starred + badged that stays
 *  selectable. */
export const LoadingAndPruned: Story = {
  render: () => {
    function Demo() {
      const [selected, setSelected] = useState(true);
      return (
        <div style={{ display: "flex", gap: "var(--pl-space-3)", alignItems: "center" }}>
          <ImageThumb size="md" alt="generating · 16:20" loading />
          <ImageThumb size="md" alt="frame 7 · 16:18" pruned />
          <ImageThumb
            size="md"
            alt="hero · 16:15"
            src={frame(1)}
            starred
            badge={<Badge status="success">new</Badge>}
            selected={selected}
            onSelect={() => setSelected((s) => !s)}
          />
        </div>
      );
    }
    return <Demo />;
  },
};
