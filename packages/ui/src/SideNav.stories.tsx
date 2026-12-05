import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { SideNav, Tabs } from "./navigation";

const meta: Meta = { title: "Components/Navigation/SideNav" };
export default meta;
type Story = StoryObj;

// A couple of inline glyphs so the icon slot is exercised (consumers pass Lucide).
const Dot = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="8" cy="8" r="5" />
  </svg>
);
const Square = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <rect x="3" y="3" width="10" height="10" rx="2" />
  </svg>
);

// The protoAgent Workspace home (issue #225): 11 sections that overflow a
// horizontal strip and read as "intense" — the case SideNav exists for.
const WORKSPACE = [
  { id: "identity", label: "Identity", icon: <Dot /> },
  { id: "settings", label: "Settings", icon: <Square /> },
  { id: "tools", label: "Tools", icon: <Dot />, badge: 8 },
  { id: "mcp", label: "MCP", icon: <Square /> },
  { id: "subagents", label: "Subagents", icon: <Dot /> },
  { id: "skills", label: "Skills", icon: <Square /> },
  { id: "middleware", label: "Middleware", icon: <Dot /> },
  { id: "memory", label: "Memory", icon: <Square /> },
  { id: "system", label: "System", icon: <Dot /> },
  { id: "theme", label: "Theme", icon: <Square /> },
  { id: "plugins", label: "Plugins", icon: <Dot />, badge: 3 },
];

/** A demo panel beside the rail — the app owns this; SideNav is controlled. */
function Panel({ active }: { active: string }) {
  return (
    <div style={{ flex: 1, padding: "8px 16px", color: "var(--pl-color-fg-muted)", fontSize: "0.85rem" }}>
      <strong style={{ color: "var(--pl-color-fg)" }}>{active}</strong> panel
    </div>
  );
}

/** Default — the 11-section Workspace rail, controlled like Tabs. The Tools (`8`) and Plugins
 *  (`3`) badges pass a RAW number: SideNav wraps the value in `Count` itself, so never pass a
 *  `<Count>` element (that would nest a pill inside a pill). */
export const Default: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("identity");
      return (
        <div style={{ display: "flex", gap: 16, width: 520, minHeight: 320 }}>
          <div style={{ width: 200, flexShrink: 0 }}>
            <SideNav ariaLabel="Workspace sections" items={WORKSPACE} active={active} onSelect={setActive} />
          </div>
          <Panel active={active} />
        </div>
      );
    }
    return <Demo />;
  },
};

/** Grouped — labeled clusters for a longer IA (uppercase eyebrows), plus a
 *  `disabled` row and a `locked` (gated) section. */
export const Grouped: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("profile");
      return (
        <div style={{ display: "flex", gap: 16, width: 520, minHeight: 360 }}>
          <div style={{ width: 200, flexShrink: 0 }}>
            <SideNav
              ariaLabel="Settings sections"
              active={active}
              onSelect={setActive}
              groups={[
                {
                  label: "Account",
                  items: [
                    { id: "profile", label: "Profile", icon: <Dot /> },
                    { id: "billing", label: "Billing", icon: <Square />, badge: "PWYW" },
                    { id: "security", label: "Security", icon: <Dot /> },
                  ],
                },
                {
                  label: "Workspace",
                  items: [
                    { id: "members", label: "Members", icon: <Square />, badge: 12 },
                    { id: "integrations", label: "Integrations", icon: <Dot /> },
                    { id: "audit", label: "Audit log", icon: <Square />, locked: true },
                    { id: "danger", label: "Danger zone", icon: <Dot />, disabled: true },
                  ],
                },
              ]}
            />
          </div>
          <Panel active={active} />
        </div>
      );
    }
    return <Demo />;
  },
};

/** With header — a segmented scope toggle pinned above the rail (the
 *  Host / App | Workspace pattern from protoAgent settings, #218 + #225). The
 *  toggle swaps which section set the rail shows. */
export const WithHeader: Story = {
  render: () => {
    function Demo() {
      const [scope, setScope] = useState("workspace");
      const [active, setActive] = useState("identity");
      const host = [
        { id: "general", label: "General", icon: <Dot /> },
        { id: "appearance", label: "Appearance", icon: <Square /> },
        { id: "updates", label: "Updates", icon: <Dot /> },
      ];
      const sections = scope === "host" ? host : WORKSPACE;
      return (
        <div style={{ display: "flex", gap: 16, width: 520, minHeight: 360 }}>
          <div style={{ width: 210, flexShrink: 0 }}>
            <SideNav
              ariaLabel="Settings sections"
              active={active}
              onSelect={setActive}
              items={sections}
              header={
                <Tabs
                  variant="segmented"
                  ariaLabel="Settings scope"
                  active={scope}
                  onSelect={(s) => {
                    setScope(s);
                    setActive((s === "host" ? host : WORKSPACE)[0].id);
                  }}
                  items={[
                    { id: "host", label: "Host / App" },
                    { id: "workspace", label: "Workspace" },
                  ]}
                />
              }
            />
          </div>
          <Panel active={active} />
        </div>
      );
    }
    return <Demo />;
  },
};

/** Responsive — drag the container narrower than ~15rem and the rail collapses to
 *  a `<select>` (container query on its own width, so it works inside a narrow
 *  column, not just at mobile viewports). */
export const Responsive: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("identity");
      return (
        <div style={{ width: 260, resize: "horizontal", overflow: "auto", padding: 8, border: "1px dashed var(--pl-color-border)", borderRadius: "var(--pl-radius)" }}>
          <SideNav responsive ariaLabel="Workspace sections" items={WORKSPACE} active={active} onSelect={setActive} />
          <div style={{ paddingTop: 12, color: "var(--pl-color-fg-muted)", fontSize: "0.8rem" }}>
            ← drag the right edge narrower than ~240px
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Collapsed — `collapsed` forces the compact ghost-trigger picker (radio `Menu`) at ANY width,
 *  with no section rail. The wide container proves it stays compact even far past the responsive
 *  ~15rem threshold — the Work view header pattern, where there's no room for a column. Groups
 *  become `MenuLabel` headings in the menu; raw-number badges, a `disabled` row, and a `locked`
 *  (gated) row all survive the collapse. */
export const Collapsed: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("members");
      return (
        <div style={{ width: 520, minHeight: 240, padding: 16, border: "1px dashed var(--pl-color-border)", borderRadius: "var(--pl-radius)" }}>
          <div style={{ maxWidth: 320 }}>
            <SideNav
              collapsed
              ariaLabel="Workspace sections"
              active={active}
              onSelect={setActive}
              groups={[
                {
                  label: "Account",
                  items: [
                    { id: "profile", label: "Profile", icon: <Dot /> },
                    { id: "billing", label: "Billing", icon: <Square />, badge: 2 },
                    { id: "security", label: "Security", icon: <Dot /> },
                  ],
                },
                {
                  label: "Workspace",
                  items: [
                    { id: "members", label: "Members", icon: <Square />, badge: 12 },
                    { id: "integrations", label: "Integrations", icon: <Dot /> },
                    { id: "audit", label: "Audit log", icon: <Square />, locked: true },
                    { id: "danger", label: "Danger zone", icon: <Dot />, disabled: true },
                  ],
                },
              ]}
            />
          </div>
          <div style={{ paddingTop: 12, color: "var(--pl-color-fg-muted)", fontSize: "0.8rem" }}>
            compact picker at full width — no rail, regardless of container size
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Collapsed — fit content in a wide header. `fit="content"` makes the collapsed ghost trigger hug
 *  its label (icon · label · chevron) instead of stretching into one full-width bar, so in a wide
 *  header (~1,400px, e.g. a wide dialog) the chevron stays beside the label. In the narrow 12rem
 *  container below, the trigger is capped at the container width and the long label truncates
 *  with an ellipsis. */
export const CollapsedFitContent: Story = {
  name: "Collapsed — fit content in a wide header",
  render: () => {
    function Demo() {
      const [active, setActive] = useState("identity");
      const [narrowActive, setNarrowActive] = useState("long");
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--pl-space-4)" }}>
          <div
            style={{
              width: 1400,
              display: "flex",
              alignItems: "center",
              padding: "var(--pl-space-2) var(--pl-space-4)",
              border: "var(--pl-border-width) dashed var(--pl-color-border)",
              borderRadius: "var(--pl-radius)",
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <SideNav collapsed fit="content" ariaLabel="Workspace sections" items={WORKSPACE} active={active} onSelect={setActive} />
            </div>
          </div>
          <div style={{ width: "12rem", border: "var(--pl-border-width) dashed var(--pl-color-border)", borderRadius: "var(--pl-radius)" }}>
            <SideNav
              collapsed
              fit="content"
              ariaLabel="Workspace sections"
              active={narrowActive}
              onSelect={setNarrowActive}
              items={[
                { id: "long", label: "Integrations and connected services", icon: <Dot /> },
                { id: "short", label: "Profile", icon: <Square /> },
              ]}
            />
          </div>
          <div style={{ color: "var(--pl-color-fg-muted)", fontSize: "var(--pl-font-size-sm)" }}>
            top: the trigger hugs its label in a 1,400px header · bottom: a 12rem container truncates the label
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};
