import type { Meta, StoryObj } from "@storybook/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

// PROTOTYPE / SPIKE — not the shipped AppShell. A throwaway to get on the same page
// about the "bottom dock" idea (status-bar model):
//   - the UTIL BAR stays pinned at the very bottom (full width), holding the centered
//     DnD drop zone for rail icons;
//   - the BOTTOM PANEL opens ABOVE the util bar (full width);
//   - a thin DRAG HANDLE on top of the panel opens/resizes it — pushing the rails +
//     content up — while the util bar itself never moves.
// Closing a side panel leaves a clean top/bottom split.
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
  const bottomOpen = bottomH > 8; // the dock can be opened (and shown empty) via the handle too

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

  // Rows top→bottom: header · content (flex, gets pushed up) · drag handle · bottom panel · util bar (pinned).
  return (
    <div className="bd-shell" style={{ gridTemplateRows: `40px minmax(0,1fr) 8px ${bottomOpen ? bottomH : 0}px 30px` }}>
      <style>{CSS}</style>

      <header className="bd-header">
        protoAgent — bottom-dock prototype
        <span className="bd-header__hint">drop a rail icon on the centered util zone ↓ · drag the handle above the util bar to open/resize · toggle a side for the split</span>
      </header>

      {/* TOP AREA — the existing left/right split (1 or 2 columns). Shrinks as the dock grows. */}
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

      {/* DRAG HANDLE — sits on TOP of the bottom panel (just above the util bar when closed).
          Grab it to open / resize / close; pushes the rails + content up. The util bar stays put. */}
      <div className={`bd-handle ${bottomOpen ? "bd-handle--open" : ""}`} onPointerDown={onGripDown} title="drag to open / resize the bottom dock">
        <span className="bd-handle__grip" />
      </div>

      {/* BOTTOM PANEL — full width, between the handle and the pinned util bar */}
      <section
        className={`bd-bottom ${over === "bottom" ? "bd-bottom--over" : ""}`}
        style={{ display: bottomOpen ? "flex" : "none" }}
        onDragOver={(e) => { e.preventDefault(); setOver("bottom"); }}
        onDrop={() => drop("bottom")}
      >
        {inDock("bottom").length ? (
          <>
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
          </>
        ) : (
          <div className="bd-empty">empty bottom dock — drop a surface on the util zone below ▾</div>
        )}
      </section>

      {/* UTIL BAR — PINNED at the very bottom; its CENTER is the DnD drop zone (never moves) */}
      <div className="bd-util">
        <div className="bd-util__side">
          <button className="bd-util__btn" onClick={() => setLeftOpen((v) => !v)}>{leftOpen ? "⊣" : "⊢"} left</button>
          <button className="bd-util__btn" onClick={() => setRightOpen((v) => !v)}>right {rightOpen ? "⊢" : "⊣"}</button>
        </div>
        <div
          className={`bd-util__center ${over === "bottom" ? "bd-util__center--over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver("bottom"); }}
          onDragLeave={() => setOver((z) => (z === "bottom" ? null : z))}
          onDrop={() => drop("bottom")}
          title="drop a rail icon here to dock it to the bottom"
        >
          <span className="bd-util__hint">{over === "bottom" ? "drop to dock ▾" : "▾ bottom dock — drop a surface"}</span>
        </div>
        <div className="bd-util__side bd-util__side--end">
          <button className="bd-util__btn" onClick={() => setBottomH((h) => (h > 8 ? 0 : 220))}>
            {bottomOpen ? "▾ close" : "▴ open"} dock
          </button>
        </div>
      </div>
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
.bd-util__center--over { background: color-mix(in oklch, var(--pl-color-fg) 14%, transparent); color: var(--pl-color-fg);
  outline: 1px dashed var(--pl-color-fg); outline-offset: -3px; }
.bd-util__hint { font-size: 11px; white-space: nowrap; }

/* Drag handle — rides on TOP of the bottom panel (just above the util bar when closed) */
.bd-handle { display: grid; place-items: center; cursor: row-resize; background: var(--pl-color-bg-raised);
  border-top: 1px solid var(--pl-color-border); }
.bd-handle:hover, .bd-handle--open { background: var(--pl-color-bg-hover); }
.bd-handle__grip { width: 34px; height: 3px; border-radius: 2px; background: var(--pl-color-border-strong); }
.bd-handle:hover .bd-handle__grip { background: var(--pl-color-fg-muted); }

/* Bottom panel — full width */
.bd-bottom { display: flex; flex-direction: column; min-height: 0; background: var(--pl-color-bg); border-top: 1px solid var(--pl-color-border); }
.bd-bottom--over { outline: 2px dashed var(--pl-color-fg); outline-offset: -2px; }
`;

export const Prototype: Story = { render: () => <BottomDockShell /> };
