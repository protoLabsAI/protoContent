import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { TabBar } from "./navigation";
import type { TabBarItem } from "./navigation";

const meta: Meta = { title: "Components/Navigation/TabBar" };
export default meta;
type Story = StoryObj;

/** Full browser-style session tabs: close ✕, double-click to rename, "+" to add.
 *  Drop any callback to hide its affordance. On a narrow canvas the strip scrolls;
 *  for the collapsed ghost-menu switcher in narrow containers, see the Responsive
 *  and ResponsiveSwitcher stories. */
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

/** `onReorder` — drag a tab to reorder the strip. Pointer drag (5px slop so a
 *  click still selects); the close ✕ and a mid-rename tab don't start a drag.
 *  Coexists with close / rename / add. */
export const Reorderable: Story = {
  render: () => {
    function Demo() {
      const [tabs, setTabs] = useState<TabBarItem[]>([
        { id: "a", label: "research" },
        { id: "b", label: "draft", badge: 3 },
        { id: "c", label: "review" },
        { id: "d", label: "ship" },
      ]);
      const [active, setActive] = useState("a");
      let seq = tabs.length;
      return (
        <div style={{ maxWidth: 560 }}>
          <TabBar
            ariaLabel="Sessions"
            items={tabs}
            activeId={active}
            onSelect={setActive}
            onReorder={setTabs}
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
            order: {tabs.map((t) => t.id).join(" → ")} · drag to reorder
          </p>
        </div>
      );
    }
    return <Demo />;
  },
};

/** `responsive` — below ~26rem of *container* width the strip collapses to a quiet
 *  ghost trigger that opens a themed DS `Menu` (+ the add "+"). Switching, adding,
 *  and — unlike the earlier `<select>` collapse — rename/close all survive (the menu
 *  carries a per-session management section). Drag the panel edge to resize. */
export const Responsive: Story = {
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
        <div
          style={{
            width: 360,
            minWidth: 180,
            maxWidth: 640,
            resize: "horizontal",
            overflow: "auto",
            padding: 12,
            border: "1px dashed var(--pl-color-border)",
            borderRadius: 8,
          }}
        >
          <TabBar
            responsive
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
            active: {active} · resize me ↘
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

/** `responsive` collapsed switcher (protoContent#609). The container is pinned narrower than
 *  the 26rem threshold, so the strip collapses to a quiet ghost trigger — active icon +
 *  ellipsized label + fixed chevron — beside the add "+". Open it to switch (radio rows:
 *  icon / label / badge / active check), or use the per-session management section (outside
 *  the radio group) to Rename… (a single editor mounts below, focused) or Close a session
 *  without selecting it. A deliberately long label demonstrates the ellipsis. */
export const ResponsiveSwitcher: Story = {
  render: () => {
    function Demo() {
      const [tabs, setTabs] = useState<TabBarItem[]>([
        { id: "a", label: "research", icon: "🔎" },
        { id: "b", label: "draft responses to the long-running onboarding thread", badge: 3, icon: "✍️" },
        { id: "c", label: "review", icon: "✅" },
      ]);
      const [active, setActive] = useState("b");
      let seq = tabs.length;
      return (
        <div style={{ width: 300, padding: 12, border: "1px dashed var(--pl-color-border)", borderRadius: 8 }}>
          <TabBar
            responsive
            ariaLabel="Sessions"
            items={tabs}
            activeId={active}
            onSelect={setActive}
            onClose={(id) => {
              setTabs((ts) => {
                const next = ts.filter((t) => t.id !== id);
                // Caller owns the active-close fallback — the DS never re-selects for you.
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
            active: {active} · open the switcher → Manage ▸ a session ▸ Rename / Close
          </p>
        </div>
      );
    }
    return <Demo />;
  },
};

/** `addDisabled` — the "+" is present but dimmed and refuses the click; `addDisabledLabel`
 *  says why (e.g. a blank tab is reused instead of duplicated). */
export const DisabledAdd: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("a");
      return (
        <div style={{ maxWidth: 420 }}>
          <TabBar
            ariaLabel="Sessions"
            items={[
              { id: "a", label: "research" },
              { id: "b", label: "draft", badge: 3 },
            ]}
            activeId={active}
            onSelect={setActive}
            onAdd={() => {}}
            addDisabled
            addDisabledLabel="Reusing the empty session"
          />
        </div>
      );
    }
    return <Demo />;
  },
};
