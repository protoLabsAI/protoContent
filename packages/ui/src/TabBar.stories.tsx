import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { TabBar } from "./navigation";
import type { TabBarItem } from "./navigation";

const meta: Meta = { title: "Components/Navigation/TabBar" };
export default meta;
type Story = StoryObj;

/** Full browser-style session tabs: close ✕, double-click to rename, "+" to add.
 *  Drop any callback to hide its affordance. On a narrow canvas the strip scrolls
 *  (it does NOT collapse to a select — that can't carry close/rename/add). */
export const Sessions: Story = {
  render: () => {
    function Demo() {
      const [tabs, setTabs] = useState<TabBarItem[]>([
        { id: "a", label: "research" },
        { id: "b", label: "draft", badge: 3 },
        { id: "c", label: "review" },
      ]);
      const [active, setActive] = useState("a");
      let seq = tabs.length;
      return (
        <div style={{ maxWidth: 520 }}>
          <TabBar
            ariaLabel="Sessions"
            items={tabs}
            activeId={active}
            onSelect={setActive}
            onClose={(id) => {
              setTabs((ts) => {
                const next = ts.filter((t) => t.id !== id);
                if (id === active && next[0]) setActive(next[0].id);
                return next;
              });
            }}
            onRename={(id, label) => setTabs((ts) => ts.map((t) => (t.id === id ? { ...t, label } : t)))}
            onAdd={() => {
              const id = `s${++seq}`;
              setTabs((ts) => [...ts, { id, label: `session ${seq}` }]);
              setActive(id);
            }}
          />
          <p style={{ fontFamily: "var(--pl-font-mono)", fontSize: 12, color: "var(--pl-color-fg-muted)" }}>
            active: {active} · double-click a tab to rename
          </p>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Read-only: no callbacks beyond select → degrades to a plain strip. */
export const SelectOnly: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("a");
      return (
        <TabBar
          ariaLabel="Views"
          items={[
            { id: "a", label: "overview" },
            { id: "b", label: "activity" },
            { id: "c", label: "settings" },
          ]}
          activeId={active}
          onSelect={setActive}
        />
      );
    }
    return <Demo />;
  },
};
