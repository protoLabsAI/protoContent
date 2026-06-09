import { Badge, Button } from "@protolabsai/ui/primitives";
import { useState } from "react";

import type { Idea } from "../lib";
import { useCockpit } from "../store";

function stageLabel(idea: Idea): string {
  switch (idea.idea_status) {
    case "accepted":
      return "ready";
    case "promoted":
      return "in progress";
    case "killed":
      return "killed";
    default:
      return idea.idea_status ?? "—";
  }
}

export function Drawer() {
  const ideas = useCockpit((s) => s.ideas);
  const inboxCount = useCockpit((s) => s.inbox.length);
  const view = useCockpit((s) => s.view);
  const setView = useCockpit((s) => s.setView);
  const activeIdeaId = useCockpit((s) => s.activeIdeaId);
  const openWorkspace = useCockpit((s) => s.openWorkspace);
  const newWorkspace = useCockpit((s) => s.newWorkspace);

  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");

  const create = () => {
    const t = title.trim();
    if (!t) return;
    void newWorkspace(t);
    setTitle("");
    setCreating(false);
  };

  return (
    <aside className="drawer">
      <div className="drawer-head">
        <h1>WORKSPACES</h1>
        <Button onClick={() => setCreating((v) => !v)}>+</Button>
      </div>

      {creating ? (
        <div style={{ padding: "8px 10px", borderBottom: "var(--pl-border-width) solid var(--pl-color-border)", display: "flex", gap: 6 }}>
          <input
            autoFocus
            className="pl-field__input grow"
            style={{ flex: 1 }}
            value={title}
            placeholder="new idea title…"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
          <Button variant="primary" onClick={create}>
            Add
          </Button>
        </div>
      ) : null}

      <div className="drawer-list">
        <button className={`ws${view === "board" ? " active" : ""}`} onClick={() => setView("board")}>
          <span className="ws-title">⊞ Overview</span>
        </button>
        <button className={`ws${view === "inbox" ? " active" : ""}`} onClick={() => setView("inbox")}>
          <span className="ws-title">⬚ Inbox</span>
          {inboxCount > 0 ? (
            <span className="ws-meta">
              <Badge status="info">{inboxCount}</Badge>
            </span>
          ) : null}
        </button>

        {ideas.map((idea) => (
          <button
            key={idea.id}
            className={`ws${view === "workspace" && idea.id === activeIdeaId ? " active" : ""}`}
            onClick={() => void openWorkspace(idea)}
          >
            <span className="ws-title">{idea.title || "(untitled)"}</span>
            <span className="ws-meta">
              <span className="dot" />
              <Badge>{stageLabel(idea)}</Badge>
            </span>
          </button>
        ))}

        {ideas.length === 0 ? (
          <p style={{ color: "var(--pl-color-fg-muted)", padding: "10px 12px", lineHeight: 1.5 }}>
            No workspaces yet. Connect with an operator key, or add one.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
