import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { ThemePanel } from "./theming";
import { Badge, Button, Callout, Tag, TextLink } from "./primitives";
import { Alert, Progress, StatusDot } from "./data";
import { Tabs } from "./navigation";

const meta: Meta = { title: "Components/Theming/ThemePanel", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;

/** A spread of real components — watch them all repaint as you drag a picker. */
function Sample() {
  const [tab, setTab] = useState("overview");
  return (
    <div style={{ display: "grid", gap: 16, maxWidth: 520 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <Button>Primary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Badge status="info">v0.15.0</Badge>
        <Tag>filter</Tag>
        <StatusDot status="success" pulse label="connected" />
      </div>
      <Tabs
        ariaLabel="Section"
        items={[
          { id: "overview", label: "Overview" },
          { id: "activity", label: "Activity", badge: 12 },
          { id: "settings", label: "Settings" },
        ]}
        active={tab}
        onSelect={setTab}
      />
      <Progress value={64} label="Indexing corpus" showValue />
      <Alert status="info" title="Live theming">
        Drag any swatch — every token resolves through <TextLink href="#">--pl-*</TextLink>, so the whole surface
        repaints in real time.
      </Alert>
      <Callout tone="success" title="on brand">
        Keep the lavender + indigo, or dial in a white-label accent and save it as a preset.
      </Callout>
    </div>
  );
}

export const LiveEditor: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start", padding: 24, flexWrap: "wrap" }}>
      {/* The panel fills its container — the host sizes it (here a 400×560 box). */}
      <div style={{ width: 400, height: 560 }}>
        <ThemePanel />
      </div>
      <div style={{ flex: "1 1 360px" }}>
        <Sample />
      </div>
    </div>
  ),
};
