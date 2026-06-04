import { useState } from "react";

import type { Idea } from "../lib";
import { useCockpit } from "../store";

function stageLabel(idea: Idea): string {
  switch (idea.idea_status) {
    case "refined":
      return "refined";
    case "promoted":
      return "in progress";
    case "killed":
      return "killed";
    default:
      return "raw";
  }
}

export function Drawer() {
  const ideas = useCockpit((s) => s.ideas);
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
        <button className="btn" onClick={() => setCreating((v) => !v)}>
          +
        </button>
      </div>

      {creating ? (
        <div style={{ padding: "8px 10px", borderBottom: "1px solid var(--border)", display: "flex", gap: 6 }}>
          <input
            autoFocus
            className="grow"
            style={{ flex: 1, background: "var(--panel)", border: "1px solid var(--border)", color: "var(--fg)", borderRadius: 6, padding: "6px 8px" }}
            value={title}
            placeholder="new idea title…"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
          <button className="btn primary" onClick={create}>
            Add
          </button>
        </div>
      ) : null}

      <div className="drawer-list">
        {ideas.length === 0 ? (
          <p style={{ color: "var(--muted)", padding: "10px 12px", lineHeight: 1.5 }}>
            No workspaces. Connect with an operator key, or add one.
          </p>
        ) : (
          ideas.map((idea) => (
            <button
              key={idea.id}
              className={`ws${idea.id === activeIdeaId ? " active" : ""}`}
              onClick={() => void openWorkspace(idea)}
            >
              <span className="ws-title">{idea.title || "(untitled)"}</span>
              <span className="ws-meta">
                <span className="dot" />
                <span className="pill">{stageLabel(idea)}</span>
              </span>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
