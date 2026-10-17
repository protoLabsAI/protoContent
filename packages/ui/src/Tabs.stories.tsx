import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Tabs } from "./navigation";

const meta: Meta = { title: "Components/Navigation/Tabs" };
export default meta;
type Story = StoryObj;

/** Default underline variant — section navigation within a panel. */
export const Default: Story = {
  render: () => {
    function Demo() {
      const [tab, setTab] = useState("overview");
      return (
        <div style={{ width: 480 }}>
          <Tabs
            ariaLabel="Section"
            active={tab}
            onSelect={setTab}
            items={[
              { id: "overview", label: "Overview" },
              { id: "activity", label: "Activity", badge: 12 },
              { id: "settings", label: "Settings" },
              { id: "locked", label: "Locked", locked: true },
            ]}
          />
          <div style={{ padding: "16px 4px", color: "var(--pl-color-fg-muted)", fontSize: "0.85rem" }}>
            Active: {tab}
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Attached variant — the strip is fused onto the panel directly below it, the
 *  standard tabbed-surface layout (an AppShell tabbed column). `attached` makes the
 *  strip a top-radiused `bg-raised` card bordered on every side but the bottom, and
 *  the immediately-following sibling loses its own top border + top radii so the
 *  strip and panel read as one continuous surface.
 *
 *  Shown next to the unattached default column for comparison: on the left the strip
 *  and panel read as one surface; on the right the plain underline strip sits above a
 *  separate bordered panel. */
export const Attached: Story = {
  render: () => {
    // One AppShell-like tabbed column: a Tabs strip over the panel it scopes.
    function Column({ attached, caption }: { attached: boolean; caption: string }) {
      const [tab, setTab] = useState("overview");
      return (
        <div style={{ width: 300, display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: 8, color: "var(--pl-color-fg-muted)", fontSize: "0.8rem" }}>{caption}</div>
          <Tabs
            attached={attached}
            ariaLabel="Section"
            active={tab}
            onSelect={setTab}
            items={[
              { id: "overview", label: "Overview" },
              { id: "activity", label: "Activity", badge: 12 },
              { id: "settings", label: "Settings" },
            ]}
          />
          {/* The panel below — a bordered, radiused surface. When the strip is
              `attached`, the `.pl-tabs--attached + *` rule strips this panel's top
              border + top radii so it fuses to the strip; unattached, it keeps its
              own border and sits below the plain underline strip. */}
          <div
            style={{
              // Unattached: nudge the separate panel off the underline strip so the
              // seam reads. Attached: flush, so the CSS fuse is visible.
              marginTop: attached ? 0 : 8,
              padding: "16px",
              border: "var(--pl-border-width) solid var(--pl-color-border)",
              borderRadius: "var(--pl-radius)",
              background: "var(--pl-color-bg-raised)",
              color: "var(--pl-color-fg-muted)",
              fontSize: "0.85rem",
            }}
          >
            Active: {tab}
          </div>
        </div>
      );
    }
    return (
      <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>
        <Column attached caption="attached — fused surface" />
        <Column attached={false} caption="default — separate panel" />
      </div>
    );
  },
};

/** Segmented variant — a pill-style mode/scope toggle. Semantically a set of
 *  toggle buttons (not a tab strip), so it gets `role="group"` + `aria-pressed`.
 *  Use for binary or few-way selections that switch what the tabs below scope to — e.g.
 *  the Host / App | Workspace home toggle in protoAgent settings (issue #218). */
export const Segmented: Story = {
  render: () => {
    function Demo() {
      const [scope, setScope] = useState("host");
      const [section, setSection] = useState("general");
      return (
        <div style={{ width: 480, display: "flex", flexDirection: "column", gap: 0 }}>
          <div style={{ padding: "12px 0 8px" }}>
            <Tabs
              variant="segmented"
              ariaLabel="Settings scope"
              active={scope}
              onSelect={setScope}
              items={[
                { id: "host", label: "Host / App" },
                { id: "workspace", label: "Workspace" },
              ]}
            />
          </div>
          <Tabs
            ariaLabel="Settings section"
            active={section}
            onSelect={setSection}
            items={[
              { id: "general", label: "General" },
              { id: "appearance", label: "Appearance" },
              { id: "integrations", label: "Integrations", badge: 2 },
            ]}
          />
          <div style={{ padding: "16px 4px", color: "var(--pl-color-fg-muted)", fontSize: "0.85rem" }}>
            {scope} → {section}
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Segmented with icons — the icon slot works the same as in default Tabs. */
export const SegmentedWithIcons: Story = {
  render: () => {
    function Demo() {
      const [value, setValue] = useState("list");
      return (
        <Tabs
          variant="segmented"
          ariaLabel="View mode"
          active={value}
          onSelect={setValue}
          items={[
            {
              id: "list",
              label: "List",
              icon: (
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M3 4h10M3 8h10M3 12h10" />
                </svg>
              ),
            },
            {
              id: "grid",
              label: "Grid",
              icon: (
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" />
                  <rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" />
                </svg>
              ),
            },
          ]}
        />
      );
    }
    return <Demo />;
  },
};
