import type { Meta, StoryObj } from "@storybook/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

// PROTOTYPE / SPIKE — not the shipped AppShell. A throwaway to get on the same page
// about the "bottom dock" idea: a third surface dock whose drop target is the CENTERED
// section of the util bar, and a full-width bottom panel that the util bar caps —
// drag the util bar up/down to open/close it (the same gesture as the side `|` dividers,
// just on the vertical axis). Closing a side panel leaves a clean top/bottom split.
const meta: Meta = {
  title: "Components/AppShell/Bottom Dock (prototype)",
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

type Dock = "left" | "right" | "bottom";
type Surface = { id: string; label: string; glyph: string };

const SURFACES: Surface[] = [
  { id: "chat", label: "Chat", glyph: "💬" },
  { id: "activity", label: "Activity", glyph: "📈" },
  { id: "settings", label: "Settings", glyph: "⚙" },
  { id: "beads", label: "Beads", glyph: "▣" },
  { id: "goals", label: "Goals", glyph: "◎" },
  { id: "terminal", label: "Terminal", glyph: "▦" },
  { id: "logs", label: "Logs", glyph: "≣" },
];
const INITIAL: Record<string, Dock> = {
  chat: "left", activity: "left", settings: "left",
  beads: "right", goals: "right",
  terminal: "bottom", logs: "bottom",
};

const MAX_FRAC = 0.6; // bottom panel caps at 60% of the viewport
const SNAP_CLOSED = 56; // drag below this → snap shut

function BottomDockShell() {
  const [dock, setDock] = useState<Record<string, Dock>>(INITIAL);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [bottomH, setBottomH] = useState(200); // px; 0 = closed
  const [activeBottom, setActiveBottom] = useState("terminal");
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Dock | null>(null);

  const inDock = (d: Dock) => SURFACES.filter((s) => dock[s.id] === d);
  const bottomOpen = bottomH > 8 && inDock("bottom").length > 0;

  // ── vertical resize: drag the util bar up/down (mirrors the side dividers) ──
  const resize = useRef<{ y: number; h: number } | null>(null);
  const onGripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resize.current = { y: e.clientY, h: bottomH };
    const move = (ev: PointerEvent) => {
      if (!resize.current) return;
      const next = resize.current.h + (resize.current.y - ev.clientY); // drag up → grow
      setBottomH(Math.max(0, Math.min(window.innerHeight * MAX_FRAC, next)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      resize.current = null;
      setBottomH((h) => (h < SNAP_CLOSED ? 0 : h));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // ── drop a dragged rail icon into a dock ──
  const drop = (d: Dock) => {
    if (!dragId) return;
    setDock((m) => ({ ...m, [dragId]: d }));
    if (d === "bottom") {
      setActiveBottom(dragId);
      if (bottomH < SNAP_CLOSED) setBottomH(200);
    }
    setDragId(null);
    setOver(null);
  };

  function Rail({ side }: { side: "left" | "right" }) {
    return (
      <aside
        className={`bd-rail bd-rail--${side} ${over === side ? "bd-rail--over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(side); }}
        onDragLeave={() => setOver((z) => (z === side ? null : z))}
        onDrop={() => drop(side)}
      >
        {inDock(side).map((s) => (
          <button
            key={s.id}
            className="bd-railbtn"
            draggable
            onDragStart={() => setDragId(s.id)}
            onDragEnd={() => { setDragId(null); setOver(null); }}
            title={`${s.label} — drag me to another dock`}
          >
            <span className="bd-glyph">{s.glyph}</span>
          </button>
        ))}
      </aside>
    );
  }

  const topCols = `auto ${leftOpen ? "1fr" : "0"} ${rightOpen ? "1fr" : "0"} auto`;

  return (
    <div className="bd-shell" style={{ gridTemplateRows: `40px minmax(0,1fr) auto ${bottomOpen ? bottomH : 0}px` }}>
      <style>{CSS}</style>

      <header className="bd-header">
        protoAgent — bottom-dock prototype
        <span className="bd-header__hint">drag a rail icon onto the centered util zone ↓ · drag the util bar to resize · toggle a side to see the split</span>
      </header>

      {/* TOP AREA — the existing left/right split (1 or 2 columns) */}
      <div className="bd-top" style={{ gridTemplateColumns: topCols }}>
        <Rail side="left" />
        <section className="bd-panel" style={{ display: leftOpen ? "flex" : "none" }}>
          <Panel surfaces={inDock("left")} />
        </section>
        <section className="bd-panel" style={{ display: rightOpen ? "flex" : "none" }}>
          <Panel surfaces={inDock("right")} />
        </section>
        <Rail side="right" />
      </div>

      {/* UTIL BAR — caps the bottom panel; its CENTER is the drop zone + resize grip */}
      <div className="bd-util">
        <div className="bd-util__side">
          <button className="bd-util__btn" onClick={() => setLeftOpen((v) => !v)}>{leftOpen ? "⊣" : "⊢"} left</button>
          <button className="bd-util__btn" onClick={() => setRightOpen((v) => !v)}>right {rightOpen ? "⊢" : "⊣"}</button>
        </div>
        <div
          className={`bd-util__center ${over === "bottom" ? "bd-util__center--over" : ""} ${bottomOpen ? "bd-util__center--grip" : ""}`}
          onPointerDown={bottomOpen ? onGripDown : undefined}
          onDragOver={(e) => { e.preventDefault(); setOver("bottom"); }}
          onDragLeave={() => setOver((z) => (z === "bottom" ? null : z))}
          onDrop={() => drop("bottom")}
          title={bottomOpen ? "drag to resize · drop a surface to dock here" : "drop a surface here to open the bottom dock"}
        >
          <span className="bd-grip" />
          <span className="bd-util__hint">{over === "bottom" ? "drop to dock ▾" : bottomOpen ? "drag to resize" : "drop a surface to dock ▾"}</span>
          <span className="bd-grip" />
        </div>
        <div className="bd-util__side bd-util__side--end">
          <button className="bd-util__btn" disabled={!inDock("bottom").length} onClick={() => setBottomH((h) => (h ? 0 : 220))}>
            {bottomOpen ? "▾ close" : "▴ open"} dock
          </button>
        </div>
      </div>

      {/* BOTTOM PANEL — full width, below the util bar */}
      {bottomOpen && (
        <section
          className={`bd-bottom ${over === "bottom" ? "bd-bottom--over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver("bottom"); }}
          onDrop={() => drop("bottom")}
        >
          <div className="bd-tabs">
            {inDock("bottom").map((s) => (
              <button key={s.id} className={`bd-tab ${activeBottom === s.id ? "bd-tab--active" : ""}`} onClick={() => setActiveBottom(s.id)}>
                {s.glyph} {s.label}
              </button>
            ))}
          </div>
          <div className="bd-body bd-body--mono">
            {(inDock("bottom").find((s) => s.id === activeBottom) ?? inDock("bottom")[0])?.label} — full-width bottom panel
          </div>
        </section>
      )}
    </div>
  );
}

function Panel({ surfaces }: { surfaces: Surface[] }) {
  const [active, setActive] = useState(surfaces[0]?.id);
  if (!surfaces.length) return <div className="bd-empty">empty dock — drag a surface here</div>;
  const cur = surfaces.find((s) => s.id === active) ?? surfaces[0];
  return (
    <>
      <div className="bd-tabs">
        {surfaces.map((s) => (
          <button key={s.id} className={`bd-tab ${cur.id === s.id ? "bd-tab--active" : ""}`} onClick={() => setActive(s.id)}>{s.glyph} {s.label}</button>
        ))}
      </div>
      <div className="bd-body">{cur.label} content</div>
    </>
  );
}

const CSS = `
.bd-shell { position: absolute; inset: 0; display: grid; background: var(--pl-color-bg); color: var(--pl-color-fg);
  font: 13px/1.45 var(--pl-font-sans, system-ui, sans-serif); user-select: none; }
.bd-header { display: flex; align-items: center; gap: 12px; padding: 0 14px; border-bottom: 1px solid var(--pl-color-border);
  font-weight: 600; }
.bd-header__hint { font-weight: 400; font-size: 11px; color: var(--pl-color-fg-muted); }
.bd-top { display: grid; min-height: 0; }
.bd-rail { display: flex; flex-direction: column; gap: 6px; padding: 10px 8px; background: var(--pl-color-bg-raised); }
.bd-rail--left { border-right: 1px solid var(--pl-color-border); }
.bd-rail--right { border-left: 1px solid var(--pl-color-border); }
.bd-rail--over { outline: 2px dashed var(--pl-color-fg); outline-offset: -2px; }
.bd-railbtn { width: 34px; height: 34px; display: grid; place-items: center; cursor: grab;
  background: var(--pl-color-bg); border: 1px solid var(--pl-color-border); border-radius: var(--pl-radius); color: var(--pl-color-fg); }
.bd-railbtn:hover { background: var(--pl-color-bg-hover); }
.bd-glyph { font-size: 16px; line-height: 1; }
.bd-panel { flex-direction: column; min-width: 0; overflow: hidden; border-right: 1px solid var(--pl-color-border); }
.bd-panel:last-of-type { border-right: none; }
.bd-tabs { display: flex; gap: 2px; padding: 6px 8px 0; border-bottom: 1px solid var(--pl-color-border); }
.bd-tab { padding: 5px 10px; border: none; border-radius: var(--pl-radius) var(--pl-radius) 0 0; background: none; cursor: pointer;
  color: var(--pl-color-fg-muted); font: inherit; }
.bd-tab--active { background: var(--pl-color-bg-raised); color: var(--pl-color-fg); }
.bd-body { flex: 1; min-height: 0; display: grid; place-items: center; color: var(--pl-color-fg-muted); }
.bd-body--mono { font-family: var(--pl-font-mono, ui-monospace, monospace); }
.bd-empty { flex: 1; display: grid; place-items: center; color: var(--pl-color-fg-subtle); font-style: italic; }

/* Util bar = the bottom panel's top edge / handle */
.bd-util { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; height: 30px;
  border-top: 1px solid var(--pl-color-border); border-bottom: 1px solid var(--pl-color-border);
  background: var(--pl-color-bg-raised); }
.bd-util__side { display: flex; gap: 6px; padding: 0 10px; }
.bd-util__side--end { justify-content: flex-end; }
.bd-util__btn { padding: 3px 8px; font-size: 11px; background: none; border: 1px solid var(--pl-color-border);
  border-radius: var(--pl-radius); color: var(--pl-color-fg-muted); cursor: pointer; }
.bd-util__btn:hover:not(:disabled) { color: var(--pl-color-fg); }
.bd-util__btn:disabled { opacity: 0.4; cursor: default; }
.bd-util__center { display: flex; align-items: center; justify-content: center; gap: 10px; height: 100%; padding: 0 18px;
  border-left: 1px solid var(--pl-color-border); border-right: 1px solid var(--pl-color-border); color: var(--pl-color-fg-muted); }
.bd-util__center--grip { cursor: row-resize; }
.bd-util__center--over { background: color-mix(in oklch, var(--pl-color-fg) 12%, transparent); color: var(--pl-color-fg); }
.bd-util__hint { font-size: 11px; white-space: nowrap; }
.bd-grip { width: 22px; height: 3px; border-radius: 2px; background: var(--pl-color-border-strong); }

/* Bottom panel — full width */
.bd-bottom { display: flex; flex-direction: column; min-height: 0; background: var(--pl-color-bg); border-top: 1px solid var(--pl-color-border); }
.bd-bottom--over { outline: 2px dashed var(--pl-color-fg); outline-offset: -2px; }
`;

export const Prototype: Story = { render: () => <BottomDockShell /> };
