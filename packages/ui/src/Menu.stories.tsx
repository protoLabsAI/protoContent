import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./primitives";
import { Menu, MenuFilter, MenuGroup, MenuHandle, MenuItem, MenuLabel, MenuSeparator, MenuSub } from "./menu";

const meta: Meta = { title: "Components/Menu" };
export default meta;
type Story = StoryObj;

// Tiny inline icon so stories stay dependency-free.
const Dot = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="8" cy="8" r="3" />
  </svg>
);

const Items = () => (
  <>
    <MenuLabel>Rail surface</MenuLabel>
    <MenuItem icon={<Dot />}>Move up</MenuItem>
    <MenuItem icon={<Dot />}>Move down</MenuItem>
    <MenuSub label="Move to other rail" icon={<Dot />}>
      <MenuItem>Left rail</MenuItem>
      <MenuItem>Right rail</MenuItem>
    </MenuSub>
    <MenuSeparator />
    <MenuItem disabled icon={<Dot />}>
      Pin (coming soon)
    </MenuItem>
    <MenuItem destructive icon={<Dot />}>
      Remove surface
    </MenuItem>
  </>
);

export const Trigger: Story = {
  render: () => (
    <Menu trigger={<Button>Surface actions ▾</Button>}>
      <Items />
    </Menu>
  ),
};

// External-link glyph for the trailing-action demo.
const ExternalLinkIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M6 3H3v10h10v-3M9 3h4v4M13 3 7 9" />
  </svg>
);

// MenuItem with a trailing secondary action — the row's onSelect is the primary
// action (switch agent); the trailing glyph is a second action (open in a new
// window) that doesn't trigger onSelect or close the menu. (The agent-switcher pattern.)
export const TrailingAction: Story = {
  render: () => (
    <Menu trigger={<Button>Switch agent ▾</Button>}>
      <MenuLabel>Fleet</MenuLabel>
      {["host", "ava", "roxy"].map((name) => (
        <MenuItem
          key={name}
          icon={<Dot />}
          onSelect={() => {}}
          action={{ icon: <ExternalLinkIcon />, label: `Open ${name} in a new window`, onClick: () => {} }}
        >
          {name}
        </MenuItem>
      ))}
    </Menu>
  ),
};

export const RightClickAtCoords: Story = {
  render: () => {
    function Demo() {
      const menu = useRef<MenuHandle>(null);
      return (
        <>
          <div
            onContextMenu={(e) => {
              e.preventDefault();
              menu.current?.open({ x: e.clientX, y: e.clientY });
            }}
            style={{
              height: 180,
              display: "grid",
              placeItems: "center",
              border: "1px dashed var(--pl-color-border-strong)",
              borderRadius: 4,
              color: "var(--pl-color-fg-muted)",
              fontFamily: "var(--pl-font-mono)",
              fontSize: 13,
              userSelect: "none",
            }}
          >
            right-click anywhere in this box
          </div>
          <Menu ref={menu}>
            <Items />
          </Menu>
        </>
      );
    }
    return <Demo />;
  },
};

// A long menu (42 items) is taller than the base `.pl-menu` height cap
// (max-height: var(--radix-dropdown-menu-content-available-height, 60vh)), so the
// popover scrolls instead of running off the bottom of the viewport. Open it from
// this constrained frame and page down with the arrow keys: Radix keeps roving
// focus, so every item — top to bottom — is reachable and scrolls into view.
const longItems = Array.from({ length: 42 }, (_, i) => `Item ${String(i + 1).padStart(2, "0")}`);

export const LongMenu: Story = {
  render: () => (
    <div
      style={{
        maxHeight: 240,
        display: "grid",
        placeItems: "center",
        padding: 16,
        border: "1px dashed var(--pl-color-border-strong)",
        borderRadius: 4,
      }}
    >
      <Menu trigger={<Button>Open long menu ▾</Button>}>
        {longItems.map((label) => (
          <MenuItem key={label} icon={<Dot />}>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </div>
  ),
};

// Passing `className` merges an extra class onto the base `pl-menu` (via cx),
// a per-instance hook for app-specific tweaks without forking the component —
// `pl-menu` is never dropped, so all the base styling still applies. Here the
// custom class widens the menu.
export const CustomClassName: Story = {
  render: () => (
    <>
      <style>{`.pl-menu--wide { min-width: 320px; }`}</style>
      <Menu trigger={<Button>Wide menu ▾</Button>} className="pl-menu--wide">
        <Items />
      </Menu>
    </>
  ),
};

// MenuFilter (a filter box inside the menu) + MenuGroup (collapsible sections), the two
// pieces the fleet switcher needs. Type to filter: collapsed groups open while there's
// text, and Enter switches to the top match (here it just clears the box). Down Arrow
// from the box moves into the rows; Up Arrow from the first row comes back. Collapse a
// section by clicking its header or pressing Left Arrow on it — the menu stays open.
const FLEET = {
  Work: ["projectManager", "designSystem", "analyst", "brandLaunch"],
  Personal: ["jobCoach", "gymBro", "warBoss"],
};

function FleetSwitcherDemo({ openOnMount = false }: { openOnMount?: boolean }) {
  const menu = useRef<MenuHandle>(null);
  const [query, setQuery] = useState("");
  // Personal starts collapsed; while filtering it opens so its matches show (the
  // collapsed state is controlled, so the filter can override it without losing it).
  const [personalCollapsed, setPersonalCollapsed] = useState(true);
  const q = query.trim().toLowerCase();
  const filtering = q.length > 0;
  const rows = (names: string[]) => (filtering ? names.filter((n) => n.toLowerCase().includes(q)) : names);
  const work = rows(FLEET.Work);
  const personal = rows(FLEET.Personal);
  const top = [...work, ...personal][0];

  useEffect(() => {
    if (openOnMount) menu.current?.open();
  }, [openOnMount]);

  return (
    <Menu ref={menu} trigger={<Button>designSystem ▾</Button>}>
      <MenuFilter
        value={query}
        onValueChange={setQuery}
        onSubmit={() => setQuery("")}
        placeholder="Find an agent"
        aria-label="Find an agent by name or group"
      />
      {!filtering && (
        <MenuItem icon={<Dot />} onSelect={() => {}}>
          protoagent
        </MenuItem>
      )}
      {work.length > 0 && (
        <MenuGroup label="Work" count={work.length}>
          {work.map((n) => (
            <MenuItem key={n} icon={<Dot />} onSelect={() => {}}>
              {n}
            </MenuItem>
          ))}
        </MenuGroup>
      )}
      {personal.length > 0 && (
        <MenuGroup
          label="Personal"
          count={personal.length}
          collapsed={filtering ? false : personalCollapsed}
          onCollapsedChange={setPersonalCollapsed}
        >
          {personal.map((n) => (
            <MenuItem key={n} icon={<Dot />} onSelect={() => {}}>
              {n}
            </MenuItem>
          ))}
        </MenuGroup>
      )}
      {filtering && work.length + personal.length === 0 && (
        <MenuItem disabled>No agents match “{query.trim()}”</MenuItem>
      )}
      <MenuSeparator />
      <MenuItem icon={<Dot />} onSelect={() => {}}>
        New agent
      </MenuItem>
      <MenuItem icon={<Dot />} onSelect={() => {}}>
        Fleet settings
      </MenuItem>
    </Menu>
  );
}

export const GroupsAndFilter: Story = {
  render: () => <FleetSwitcherDemo />,
};

// Both components together, in light and dark at once. Each menu lives inside its own
// `data-theme` scope; the Menu portals its content into that scope, so the open menu
// paints the matching theme (not the page's). Both open on mount so the sections and
// filter box are visible side by side.
export const LightAndDark: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div style={{ display: "flex", gap: 0, minHeight: "32rem" }}>
      {(["light", "dark"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          style={{
            flex: 1,
            padding: "var(--pl-space-6)",
            background: "var(--pl-color-bg)",
            color: "var(--pl-color-fg)",
          }}
        >
          <p
            style={{
              margin: "0 0 var(--pl-space-4)",
              fontFamily: "var(--pl-font-mono)",
              fontSize: "var(--pl-font-size-xs)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--pl-color-fg-muted)",
            }}
          >
            {theme}
          </p>
          <FleetSwitcherDemo openOnMount />
        </div>
      ))}
    </div>
  ),
};
