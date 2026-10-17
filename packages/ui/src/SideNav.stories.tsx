import type { Meta, StoryObj } from "@storybook/react";
import { useState, type CSSProperties } from "react";
import { SideNav, Tabs } from "./navigation";

// Story-only theme palettes — the colour tokens tokens.css sets per theme — applied inline so a
// single story can show BOTH themes at once (and so the switcher's menu portal inherits a local
// theme scope opposite the toolbar root). Spacing/radius/font tokens are theme-independent and
// come from the ambient :root, so only the colour tokens need overriding here.
const LIGHT: Record<string, string> = {
  "--pl-color-bg": "#f6f7f9",
  "--pl-color-bg-raised": "#ffffff",
  "--pl-color-bg-subtle": "#eceef2",
  "--pl-color-bg-hover": "#e4e7ec",
  "--pl-color-bg-inset": "#eef0f4",
  "--pl-color-fg": "#18181b",
  "--pl-color-fg-muted": "#52525b",
  "--pl-color-fg-subtle": "#8a8a94",
  "--pl-color-border": "rgba(0, 0, 0, 0.10)",
  "--pl-color-accent": "#6164ef",
  "--pl-color-focus": "#6164ef",
};
const DARK: Record<string, string> = {
  "--pl-color-bg": "#0a0a0c",
  "--pl-color-bg-raised": "#131316",
  "--pl-color-bg-subtle": "#1c1c22",
  "--pl-color-bg-hover": "#19191d",
  "--pl-color-bg-inset": "#060608",
  "--pl-color-fg": "#ededed",
  "--pl-color-fg-muted": "#a1a1aa",
  "--pl-color-fg-subtle": "#71717a",
  "--pl-color-border": "rgba(255, 255, 255, 0.08)",
  "--pl-color-accent": "#9b87f2",
  "--pl-color-focus": "#9b87f2",
};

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

/** Default — the 11-section Workspace rail, controlled like Tabs. */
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

/** Responsive — drag the container narrower than ~15rem and the rail collapses to a quiet
 *  ghost trigger that opens a themed DS radio Menu (the same switcher the responsive TabBar
 *  uses), in place of the old native `<select>`. A container query responds to its own width,
 *  so it collapses inside a narrow column, not just at mobile viewports. */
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

// Grouped sections (labeled clusters) with a badge, a locked (gated) section and a disabled
// one — so the collapsed menu shows its group headings, active check, SVG lock and refusal.
const RESPONSIVE_GROUPS = [
  {
    label: "Account",
    items: [
      { id: "profile", label: "Profile", icon: <Dot /> },
      { id: "billing", label: "Billing", icon: <Square />, badge: "PWYW" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "members", label: "Members", icon: <Dot />, badge: 12 },
      { id: "integrations", label: <strong>Integrations</strong>, icon: <Square /> },
      { id: "audit", label: "Audit log with a long name that must ellipsize", icon: <Dot />, locked: true },
      { id: "danger", label: "Danger zone", icon: <Square />, disabled: true },
    ],
  },
];

/** Responsive (collapsed) — below ~15rem of CONTAINER width the rail collapses to the ghost
 *  switcher + themed radio Menu, in place of the old native `<select>`. A pinned `header`
 *  (here a segmented scope toggle) stays above the switcher, and the rail's group headings are
 *  preserved as section headings inside the menu.
 *
 *  Shown in BOTH themes and bracketing the 15rem threshold — 200px and 240px collapse to the
 *  switcher, 300px keeps the expanded rail. Open a collapsed menu to see the grouped radio
 *  rows with icon/badge/active-check, the rich and long labels, and the locked (SVG lock,
 *  refused) + disabled (refused) rows. The menu inherits each column's local theme scope. */
export const ResponsiveCollapsed: Story = {
  render: () => {
    function Case({ width, caption }: { width: number; caption: string }) {
      const [active, setActive] = useState("profile");
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: "0.75rem", color: "var(--pl-color-fg-subtle)" }}>{caption}</span>
          <div style={{ width }}>
            <SideNav
              responsive
              ariaLabel="Settings sections"
              active={active}
              onSelect={setActive}
              groups={RESPONSIVE_GROUPS}
              header={
                <Tabs
                  variant="segmented"
                  ariaLabel="Settings scope"
                  active="workspace"
                  onSelect={() => {}}
                  items={[
                    { id: "host", label: "Host" },
                    { id: "workspace", label: "Workspace" },
                  ]}
                />
              }
            />
          </div>
        </div>
      );
    }
    function ThemeBlock({ mode }: { mode: "light" | "dark" }) {
      const vars = (mode === "light" ? LIGHT : DARK) as unknown as CSSProperties;
      return (
        <div
          data-theme={mode}
          style={{
            ...vars,
            background: "var(--pl-color-bg)",
            color: "var(--pl-color-fg)",
            padding: "var(--pl-space-5)",
            borderRadius: "var(--pl-radius-lg)",
            display: "flex",
            gap: "var(--pl-space-5)",
            alignItems: "flex-start",
          }}
        >
          <Case width={200} caption="200px — below 15rem → collapsed" />
          <Case width={240} caption="240px — at the 15rem threshold → collapsed" />
          <Case width={300} caption="300px — above 15rem → expanded rail" />
        </div>
      );
    }
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <ThemeBlock mode="light" />
        <ThemeBlock mode="dark" />
      </div>
    );
  },
};
