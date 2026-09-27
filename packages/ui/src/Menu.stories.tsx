import type { Meta, StoryObj } from "@storybook/react";
import { useRef } from "react";
import { Button } from "./primitives";
import { Menu, MenuHandle, MenuItem, MenuLabel, MenuSeparator, MenuSub } from "./menu";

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
