import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Badge, Button } from "./primitives";
import { PanelHeader, Tabs } from "./navigation";
import { MobileNav } from "./app-shell";
import type { MobileItem } from "./app-shell";

const meta: Meta = { title: "Components/Navigation" };
export default meta;
type Story = StoryObj;

const Glyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
  </svg>
);

export const Panel: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 20, maxWidth: 560 }}>
      <div style={{ border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
        <PanelHeader
          kicker="agent · streaming-router"
          title="Activity"
          actions={
            <>
              <Button>Filter</Button>
              <Button variant="primary">New run</Button>
            </>
          }
        />
        <div style={{ padding: 16, color: "var(--pl-color-fg-muted)", fontSize: 13 }}>panel body…</div>
      </div>

      <div style={{ border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
        <PanelHeader compact title="Inbox" actions={<Badge status="warning">3 unread</Badge>} />
        <div style={{ padding: 12, color: "var(--pl-color-fg-muted)", fontSize: 13 }}>compact, nested panel…</div>
      </div>
    </div>
  ),
};

export const TabsWithSlots: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("activity");
      return (
        <Tabs
          active={active}
          onSelect={setActive}
          items={[
            { id: "chat", label: "Chat", icon: <Glyph /> },
            { id: "activity", label: "Activity", icon: <Glyph />, badge: 12 },
            { id: "knowledge", label: "Knowledge", icon: <Glyph /> },
            { id: "plugins", label: "Plugins", icon: <Glyph />, badge: "new" },
            { id: "settings", label: "Settings", icon: <Glyph /> },
            { id: "billing", label: "Billing", icon: <Glyph />, locked: true, disabled: true },
          ]}
        />
      );
    }
    return <Demo />;
  },
};

// The mobile bottom-bar. The default renders a built-in "All surfaces" (More) tab
// that opens the full surface list in a Drawer. Hosts that fold "more" into their
// own chrome (e.g. protoAgent's header drawer, which otherwise has to hide the DS
// tab with a CSS override) pass `moreTab={false}` to drop the tab and its sheet.
const MOBILE_SURFACES: MobileItem[] = [
  { id: "chat", label: "Chat", icon: <Glyph /> },
  { id: "activity", label: "Activity", icon: <Glyph /> },
  { id: "flows", label: "Flows", icon: <Glyph /> },
  { id: "inbox", label: "Inbox", icon: <Glyph /> },
];

export const MobileNavMoreTab: Story = {
  name: "MobileNav (moreTab default vs off)",
  render: () => {
    function Demo() {
      const [active, setActive] = useState("chat");
      const quickBarIds = ["chat", "activity", "flows", "inbox"];
      return (
        <div style={{ display: "grid", gap: 24, maxWidth: 380 }}>
          <div>
            <div style={{ padding: "0 4px 8px", color: "var(--pl-color-fg-muted)", fontSize: 12 }}>
              Default — built-in “More” tab opens the full list
            </div>
            <div style={{ border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
              <MobileNav items={MOBILE_SURFACES} activeId={active} onSelect={setActive} quickBarIds={quickBarIds} />
            </div>
          </div>
          <div>
            <div style={{ padding: "0 4px 8px", color: "var(--pl-color-fg-muted)", fontSize: 12 }}>
              <code>moreTab=&#123;false&#125;</code> — no “All surfaces” tab (host owns “more”)
            </div>
            <div style={{ border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
              <MobileNav items={MOBILE_SURFACES} activeId={active} onSelect={setActive} quickBarIds={quickBarIds} moreTab={false} />
            </div>
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

export const TabsResponsive: Story = {
  name: "Tabs (responsive → dropdown)",
  render: () => {
    function Demo() {
      const [active, setActive] = useState("activity");
      const items = [
        { id: "overview", label: "Overview", icon: <Glyph /> },
        { id: "activity", label: "Activity", icon: <Glyph />, badge: 12 },
        { id: "knowledge", label: "Knowledge", icon: <Glyph /> },
        { id: "settings", label: "Settings", icon: <Glyph /> },
      ];
      // A container query responds to the Tabs' own width — resize these boxes (not
      // the window) to see the wide one stay a strip and the narrow one collapse.
      return (
        <div style={{ display: "grid", gap: 24 }}>
          <div style={{ width: 520, border: "1px solid var(--pl-color-border)", borderRadius: 4, padding: 8 }}>
            <Tabs responsive ariaLabel="Section" items={items} active={active} onSelect={setActive} />
          </div>
          <div style={{ width: 260, border: "1px solid var(--pl-color-border)", borderRadius: 4, padding: 8 }}>
            <Tabs responsive ariaLabel="Section" items={items} active={active} onSelect={setActive} />
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};
