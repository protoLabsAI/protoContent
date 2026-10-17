import type { Meta, StoryObj } from "@storybook/react";
import { useState, type CSSProperties } from "react";
import { Tabs } from "./navigation";

const meta: Meta = { title: "Components/Navigation/Tabs" };
export default meta;
type Story = StoryObj;

// Story-only theme palettes — the colour tokens tokens.css sets per theme — applied inline so a
// single story can show BOTH themes at once (and so the switcher's menu portal inherits a local
// theme scope opposite the toolbar root). Spacing/radius/font tokens are theme-independent and
// come from the ambient :root, so only the colour tokens need overriding here. (Kept self-
// contained rather than importing ./themes/base, which pulls a JSON import these bundled story
// tests can't resolve.)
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

// A couple of inline glyphs so the collapsed switcher's icon slot is exercised.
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

// Items that exercise every collapsed-switcher slot: icon, badge, a rich (<strong>) label,
// a long label that must ellipsize on the trigger without losing its accessible name, a
// locked (gated) section (collapsed → SVG lock, disabled), and a disabled one.
const RESPONSIVE_ITEMS = [
  { id: "overview", label: "Overview", icon: <Dot /> },
  { id: "activity", label: "Activity", icon: <Square />, badge: 12 },
  { id: "rich", label: <strong>Important</strong>, icon: <Dot /> },
  { id: "long", label: "Really long section name that must ellipsize in the collapsed trigger", icon: <Square /> },
  { id: "audit", label: "Audit log", icon: <Dot />, locked: true },
  { id: "danger", label: "Danger zone", icon: <Square />, disabled: true },
];

/** Responsive — below ~30rem of CONTAINER width the strip collapses to a quiet ghost trigger
 *  that opens a themed DS radio Menu (the same switcher the responsive TabBar uses), in place
 *  of the old native `<select>`. A container query responds to the Tabs' own width, so it
 *  collapses inside a narrow panel/split, not just at mobile viewports.
 *
 *  Shown in BOTH themes and bracketing the 30rem threshold — 360px and 480px collapse to the
 *  switcher, 560px keeps the expanded strip. Open a collapsed menu to see the radio rows with
 *  icon/badge/active-check, the rich and long labels, and the locked (SVG lock, refused) +
 *  disabled (refused) rows. The menu inherits each column's local theme scope (the switcher's
 *  portal is scoped), so it paints correctly even on the opposite-theme root. */
export const ResponsiveCollapsed: Story = {
  render: () => {
    function Case({ width, caption }: { width: number; caption: string }) {
      const [tab, setTab] = useState("overview");
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: "0.75rem", color: "var(--pl-color-fg-subtle)" }}>{caption}</span>
          <div style={{ width }}>
            <Tabs responsive ariaLabel="Section" active={tab} onSelect={setTab} items={RESPONSIVE_ITEMS} />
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
            flexDirection: "column",
            gap: "var(--pl-space-4)",
          }}
        >
          <strong style={{ fontSize: "var(--pl-font-size-sm)" }}>{mode}</strong>
          <Case width={360} caption="360px — below 30rem → collapsed switcher" />
          <Case width={480} caption="480px — at the 30rem threshold → collapsed" />
          <Case width={560} caption="560px — above 30rem → expanded strip" />
        </div>
      );
    }
    return (
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
        <ThemeBlock mode="light" />
        <ThemeBlock mode="dark" />
      </div>
    );
  },
};
