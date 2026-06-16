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
