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
