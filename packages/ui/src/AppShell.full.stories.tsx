import type { Meta, StoryObj } from "@storybook/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { Badge, Button, Logo } from "./primitives";
import { PanelHeader } from "./navigation";
import { StatusDot } from "./data";
import { AppShell, Header, MobileNav, SurfaceRail, UtilityBar } from "./app-shell";
import type { MobileItem, RailItem } from "./app-shell";

const LOGO =
  "data:image/svg+xml," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#9b87f2"/></svg>');

const meta: Meta = { title: "Components/AppShell" };
export default meta;
type Story = StoryObj;

const G = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
  </svg>
);

const LEFT: RailItem[] = [
  { id: "chat", label: "Chat", icon: <G />, dot: true },
  { id: "activity", label: "Activity", icon: <G />, badge: 12 },
  { id: "flows", label: "Flows", icon: <G /> },
  { id: "knowledge", label: "Know", icon: <G /> },
];
const RIGHT: RailItem[] = [
  { id: "inbox", label: "Inbox", icon: <G />, badge: 3 },
  { id: "telemetry", label: "Stats", icon: <G /> },
];
const BY_ID = new Map([...LEFT, ...RIGHT].map((i) => [i.id, i] as const));

const surfaceBody = (label: string) => (
  <div style={{ flex: 1, padding: 16, color: "var(--pl-color-fg-muted)", fontSize: 13, fontFamily: "var(--pl-font-mono)" }}>
    {label} surface content…
  </div>
);

export const Full: Story = {
  render: () => {
    function Demo() {
      const [order, setOrder] = useState({ left: LEFT.map((i) => i.id), right: RIGHT.map((i) => i.id) });
      const [activeLeft, setActiveLeft] = useState("chat");
      const [activeRight, setActiveRight] = useState("inbox");
      const [rightWidth, setRightWidth] = useState(360);
      const [collapsed, setCollapsed] = useState(false);
      const [leftCollapsed, setLeftCollapsed] = useState(false);
      const leftItems = order.left.map((id) => BY_ID.get(id)!);
      const rightItems = order.right.map((id) => BY_ID.get(id)!);
      const mobile: MobileItem[] = [...LEFT, ...RIGHT].map((i) => ({ id: i.id, label: i.label, icon: i.icon }));
      return (
        <div style={{ height: 480, border: "1px solid var(--pl-color-border)", borderRadius: 4, overflow: "hidden" }}>
          <AppShell
            leftItems={leftItems}
            rightItems={rightItems}
            onRailReorder={setOrder}
            activeLeft={activeLeft}
            activeRight={activeRight}
            onSelect={(side, id) => {
              if (side === "left") {
                setActiveLeft(id);
                setLeftCollapsed(false);
              } else {
                setActiveRight(id);
                setCollapsed(false);
              }
            }}
            rightWidth={rightWidth}
            onRightWidthChange={setRightWidth}
            rightCollapsed={collapsed}
            onCollapse={setCollapsed}
            leftCollapsed={leftCollapsed}
            onLeftCollapse={setLeftCollapsed}
            leftContent={
              <>
                <PanelHeader
                  title={activeLeft}
                  actions={
                    <>
                      <Button size="sm">Action</Button>
                      <Button size="sm" variant="ghost" onClick={() => setLeftCollapsed(true)}>
                        Close
                      </Button>
                    </>
                  }
                />
                {surfaceBody(activeLeft)}
              </>
            }
            rightContent={
              <>
                <PanelHeader
                  compact
                  title={activeRight}
                  actions={
                    <Button size="sm" variant="ghost" onClick={() => setCollapsed(true)}>
                      Collapse
                    </Button>
                  }
                />
                {surfaceBody(activeRight)}
              </>
            }
            header={
              <Header
                logo={<Logo src={LOGO} alt="" />}
                name="protoAgent"
                org="protoLabs.studio"
                status={<StatusDot status="success" pulse />}
                actions={
                  <Button size="sm" variant="ghost">
                    Settings
                  </Button>
                }
              />
            }
            utilityBar={
              <UtilityBar
                start={<StatusDot status="success" pulse label="connected · 3 agents" />}
                end={
                  <>
                    <Button size="sm" variant="ghost">
                      Docs
                    </Button>
                    <Badge status="info">v0.11.0</Badge>
                  </>
                }
              />
            }
            mobileItems={mobile}
            mobileActiveId={activeLeft}
            onMobileSelect={setActiveLeft}
            quickBarIds={["chat", "activity", "flows", "inbox", "telemetry"]}
          />
        </div>
      );
    }
    return <Demo />;
  },
};

// ── Dock mode — tabs ⇄ rails in one DndContext ───────────────────────────────
// A tab strip atop the left panel that shares the rails' ONE DndContext. Drag a tab
// onto a rail to tear it out (it becomes a top-level panel/icon); drag a rail item
// onto the strip to dock it as a tab; reorder within either; ✕ closes a tab.
//
// Note the model: a torn-out tab renders in the rail because the view ids share ONE
// registry (DOCK_BY_ID) — a "view" has both a tab and a rail-icon form. Give dock
// tabs an `icon` and the host renders the active tab's content (keyed on
// `dockActiveTab`).
const Dot = ({ c }: { c: string }) => (
  <span style={{ width: 8, height: 8, borderRadius: "50%", background: c, display: "inline-block" }} />
);
const DOCK_VIEWS: (RailItem & { tabIcon: ReactNode })[] = [
  { id: "main", label: "Main", icon: <G />, tabIcon: <Dot c="var(--pl-color-status-success)" /> },
  { id: "research", label: "Research", icon: <G />, tabIcon: <Dot c="var(--pl-color-accent)" /> },
  { id: "draft", label: "Draft", icon: <G />, tabIcon: <Dot c="var(--pl-color-fg-subtle)" /> },
  { id: "review", label: "Review", icon: <G />, tabIcon: <Dot c="var(--pl-color-status-warning)" /> },
];
const DOCK_BY_ID = new Map([...LEFT, ...RIGHT, ...DOCK_VIEWS].map((i) => [i.id, i] as const));
const dockLabel = (id: string) => DOCK_BY_ID.get(id)?.label ?? id;
const dockIcon = (id: string) => (DOCK_BY_ID.get(id) as { tabIcon?: ReactNode } | undefined)?.tabIcon;

export const DockMode: Story = {
  render: () => {
    function Demo() {
      const [order, setOrder] = useState({ left: LEFT.map((i) => i.id), right: RIGHT.map((i) => i.id), bottom: [] as string[] });
      const [tabs, setTabs] = useState(DOCK_VIEWS.map((v) => v.id));
      const [activeTab, setActiveTab] = useState("main");
      const [activeLeft, setActiveLeft] = useState("chat");
      const [activeRight, setActiveRight] = useState("inbox");
      const [rightWidth, setRightWidth] = useState(340);
      const leftItems = order.left.map((id) => DOCK_BY_ID.get(id)).filter((i): i is RailItem => Boolean(i));
      const rightItems = order.right.map((id) => DOCK_BY_ID.get(id)).filter((i): i is RailItem => Boolean(i));
      return (
        <div style={{ height: 480, border: "1px solid var(--pl-color-border)", borderRadius: 4, overflow: "hidden" }}>
          <AppShell
            leftItems={leftItems}
            rightItems={rightItems}
            onRailReorder={(o) => setOrder((p) => ({ ...p, ...o }))}
            dockTabs={tabs.map((id) => ({ id, label: dockLabel(id), icon: dockIcon(id) }))}
            dockActiveTab={activeTab}
            onDockSelect={setActiveTab}
            onDockClose={(id) => setTabs((t) => t.filter((x) => x !== id))}
            onDockMove={({ order: o, tabs: t }) => {
              setOrder((p) => ({ ...p, ...o }));
              setTabs(t);
            }}
            activeLeft={activeLeft}
            activeRight={activeRight}
            onSelect={(side, id) => (side === "left" ? setActiveLeft(id) : setActiveRight(id))}
            rightWidth={rightWidth}
            onRightWidthChange={setRightWidth}
            leftContent={surfaceBody(tabs.includes(activeTab) ? `${dockLabel(activeTab)} tab` : "no tab — drag one in from a rail")}
            rightContent={surfaceBody(activeRight)}
            header={<Header logo={<Logo src={LOGO} alt="" />} name="protoAgent" org="protoLabs.studio" />}
          />
        </div>
      );
    }
    return <Demo />;
  },
};

// Bottom dock — a third full-width panel above the pinned util bar. Drag a rail icon
// onto the centered util-bar drop zone to dock it at the bottom; drag the handle on top
// of the panel to resize/collapse (which pushes the rails + content up). Closing a side
// leaves a top/bottom split.
const BOTTOM_SURFACES: RailItem[] = [
  { id: "terminal", label: "Terminal", icon: <G /> },
  { id: "logs", label: "Logs", icon: <G /> },
];

export const WithBottomDock: Story = {
  render: () => {
    function Demo() {
      const byId = new Map([...LEFT, ...RIGHT, ...BOTTOM_SURFACES].map((i) => [i.id, i] as const));
      const [order, setOrder] = useState({
        left: LEFT.map((i) => i.id),
        right: RIGHT.map((i) => i.id),
        bottom: BOTTOM_SURFACES.map((i) => i.id),
      });
      const [activeLeft, setActiveLeft] = useState("chat");
      const [activeRight, setActiveRight] = useState("inbox");
      const [activeBottom, setActiveBottom] = useState("terminal");
      const [rightWidth, setRightWidth] = useState(340);
      const [collapsed, setCollapsed] = useState(false);
      const [leftCollapsed, setLeftCollapsed] = useState(false);
      const [bottomHeight, setBottomHeight] = useState(200);
      const [bottomCollapsed, setBottomCollapsed] = useState(false);
      const leftItems = order.left.map((id) => byId.get(id)!);
      const rightItems = order.right.map((id) => byId.get(id)!);
      const bottomItems = order.bottom.map((id) => byId.get(id)!);
      const activeBot = bottomItems.find((i) => i.id === activeBottom) ?? bottomItems[0];
      return (
        <div style={{ height: 540, border: "1px solid var(--pl-color-border)", borderRadius: 4, overflow: "hidden" }}>
          <AppShell
            leftItems={leftItems}
            rightItems={rightItems}
            bottomItems={bottomItems}
            activeBottom={activeBottom}
            onRailReorder={setOrder}
            activeLeft={activeLeft}
            activeRight={activeRight}
            onSelect={(side, id) => {
              if (side === "left") { setActiveLeft(id); setLeftCollapsed(false); }
              else if (side === "right") { setActiveRight(id); setCollapsed(false); }
              else { setActiveBottom(id); setBottomCollapsed(false); }
            }}
            rightWidth={rightWidth}
            onRightWidthChange={setRightWidth}
            rightCollapsed={collapsed}
            onCollapse={setCollapsed}
            leftCollapsed={leftCollapsed}
            onLeftCollapse={setLeftCollapsed}
            bottomHeight={bottomHeight}
            onBottomHeightChange={setBottomHeight}
            bottomCollapsed={bottomCollapsed}
            onBottomCollapse={setBottomCollapsed}
            leftContent={<><PanelHeader title={activeLeft} />{surfaceBody(activeLeft)}</>}
            rightContent={<><PanelHeader compact title={activeRight} />{surfaceBody(activeRight)}</>}
            bottomContent={<><PanelHeader compact title={activeBot?.label ?? "bottom"} />{surfaceBody(activeBot?.label ?? "bottom")}</>}
            header={
              <Header logo={<Logo src={LOGO} alt="" />} name="protoAgent" org="protoLabs.studio" status={<StatusDot status="success" pulse />} />
            }
            utilityBar={
              <UtilityBar start={<StatusDot status="success" pulse label="connected · 3 agents" />} end={<Badge status="info">v0.11.0</Badge>} />
            }
          />
        </div>
      );
    }
    return <Demo />;
  },
};

// Regression repro (bottom-dock full-screen): a host that renders its topbar OUTSIDE the
// shell passes NO `header`, so the frame has no slack above the content row. Maximize must
// still fire by pulling the bottom handle to the TOP of the frame — it can't rely on an
// overshoot past the content-collapse point, which only header hosts can produce. (This is
// protoAgent's exact layout; the headered WithBottomDock story masked the bug.) Drag the
// bottom handle to the very top: the content row + util bar disappear and the panel fills.
export const WithBottomDockNoHeader: Story = {
  render: () => {
    function Demo() {
      const byId = new Map([...LEFT, ...RIGHT, ...BOTTOM_SURFACES].map((i) => [i.id, i] as const));
      const [order, setOrder] = useState({
        left: LEFT.map((i) => i.id),
        right: RIGHT.map((i) => i.id),
        bottom: BOTTOM_SURFACES.map((i) => i.id),
      });
      const [activeLeft, setActiveLeft] = useState("chat");
      const [activeRight, setActiveRight] = useState("inbox");
      const [activeBottom, setActiveBottom] = useState("terminal");
      const [rightWidth, setRightWidth] = useState(340);
      const [collapsed, setCollapsed] = useState(false);
      const [leftCollapsed, setLeftCollapsed] = useState(false);
      const [bottomHeight, setBottomHeight] = useState(200);
      const [bottomCollapsed, setBottomCollapsed] = useState(false);
      const leftItems = order.left.map((id) => byId.get(id)!);
      const rightItems = order.right.map((id) => byId.get(id)!);
      const bottomItems = order.bottom.map((id) => byId.get(id)!);
      const activeBot = bottomItems.find((i) => i.id === activeBottom) ?? bottomItems[0];
      return (
        // Host layout = protoAgent's: a fixed external topbar, then the shell fills the rest
        // (the flex:1 wrapper gives the frame's height:100% something to resolve against).
        <div style={{ height: 540, display: "flex", flexDirection: "column", border: "1px solid var(--pl-color-border)", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ flex: "0 0 48px", display: "flex", alignItems: "center", padding: "0 12px", borderBottom: "1px solid var(--pl-color-border)", background: "var(--pl-color-bg-raised)" }}>
            <Header logo={<Logo src={LOGO} alt="" />} name="protoAgent" org="protoLabs.studio" status={<StatusDot status="success" pulse />} />
          </div>
          <div style={{ flex: "1 1 0", minHeight: 0 }}>
            <AppShell
              leftItems={leftItems}
              rightItems={rightItems}
              bottomItems={bottomItems}
              activeBottom={activeBottom}
              onRailReorder={setOrder}
              activeLeft={activeLeft}
              activeRight={activeRight}
              onSelect={(side, id) => {
                if (side === "left") { setActiveLeft(id); setLeftCollapsed(false); }
                else if (side === "right") { setActiveRight(id); setCollapsed(false); }
                else { setActiveBottom(id); setBottomCollapsed(false); }
              }}
              rightWidth={rightWidth}
              onRightWidthChange={setRightWidth}
              rightCollapsed={collapsed}
              onCollapse={setCollapsed}
              leftCollapsed={leftCollapsed}
              onLeftCollapse={setLeftCollapsed}
              bottomHeight={bottomHeight}
              onBottomHeightChange={setBottomHeight}
              bottomCollapsed={bottomCollapsed}
              onBottomCollapse={setBottomCollapsed}
              leftContent={<><PanelHeader title={activeLeft} />{surfaceBody(activeLeft)}</>}
              rightContent={<><PanelHeader compact title={activeRight} />{surfaceBody(activeRight)}</>}
              bottomContent={<><PanelHeader compact title={activeBot?.label ?? "bottom"} />{surfaceBody(activeBot?.label ?? "bottom")}</>}
              utilityBar={
                <UtilityBar start={<StatusDot status="success" pulse label="connected · 3 agents" />} end={<Badge status="info">v0.11.0</Badge>} />
              }
            />
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

// Regression repro: real panels host IFRAMES (plugin views), not plain divs — the
// reason the older stories felt smooth but the app felt sloppy. The divider gesture
// runs on window pointer listeners, so without the drag overlay an iframe captures the
// pointer mid-drag: the column stops tracking and the pointer-up that commits a collapse
// is lost. Drag the divider back and forth ACROSS the iframes — it must track smoothly
// and collapse on release.
const iframeDoc = (label: string) =>
  "data:text/html," +
  encodeURIComponent(
    `<body style="margin:0;height:100vh;display:grid;place-items:center;` +
      `font-family:system-ui;background:#141417;color:#a3a3ad;text-align:center">` +
      `<div>${label} — an iframe panel.<br/>Drag the divider across me.</div></body>`,
  );

const iframePanel = (label: string) => (
  <iframe title={`${label} view`} src={iframeDoc(label)} style={{ flex: 1, width: "100%", border: "none" }} />
);

export const WithIframePanels: Story = {
  render: () => {
    function Demo() {
      const [rightWidth, setRightWidth] = useState(360);
      const [collapsed, setCollapsed] = useState(false);
      const [leftCollapsed, setLeftCollapsed] = useState(false);
      return (
        <div style={{ height: 480, border: "1px solid var(--pl-color-border)", borderRadius: 4, overflow: "hidden" }}>
          <AppShell
            leftItems={LEFT}
            rightItems={RIGHT}
            activeLeft="chat"
            activeRight="inbox"
            onSelect={() => {}}
            rightWidth={rightWidth}
            onRightWidthChange={setRightWidth}
            rightCollapsed={collapsed}
            onCollapse={setCollapsed}
            leftCollapsed={leftCollapsed}
            onLeftCollapse={setLeftCollapsed}
            leftContent={
              <>
                <PanelHeader
                  title="Chat"
                  actions={
                    <Button size="sm" variant="ghost" onClick={() => setLeftCollapsed(true)}>
                      Close
                    </Button>
                  }
                />
                {iframePanel("Left")}
              </>
            }
            rightContent={
              <>
                <PanelHeader
                  compact
                  title="Inbox"
                  actions={
                    <Button size="sm" variant="ghost" onClick={() => setCollapsed(true)}>
                      Collapse
                    </Button>
                  }
                />
                {iframePanel("Right")}
              </>
            }
            header={
              <Header
                logo={<Logo src={LOGO} alt="" />}
                name="protoAgent"
                org="protoLabs.studio"
                status={<StatusDot status="success" pulse />}
              />
            }
          />
        </div>
      );
    }
    return <Demo />;
  },
};

export const Rail: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("activity");
      return (
        <div style={{ height: 320, width: 64, border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
          <SurfaceRail
            side="left"
            ariaLabel="Surfaces"
            items={LEFT}
            activeId={active}
            onSelect={setActive}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
      );
    }
    return <Demo />;
  },
};

export const Mobile: Story = {
  render: () => {
    function Demo() {
      const [active, setActive] = useState("chat");
      const mobile: MobileItem[] = [...LEFT, ...RIGHT].map((i) => ({ id: i.id, label: i.label, icon: i.icon }));
      return (
        <div style={{ width: 360, border: "1px solid var(--pl-color-border)", borderRadius: 4 }}>
          <div style={{ height: 220, padding: 16, color: "var(--pl-color-fg-muted)", fontFamily: "var(--pl-font-mono)", fontSize: 13 }}>
            {active} surface — tap “More” for the full list
          </div>
          <MobileNav items={mobile} activeId={active} onSelect={setActive} quickBarIds={["chat", "activity", "flows", "inbox"]} />
        </div>
      );
    }
    return <Demo />;
  },
};
