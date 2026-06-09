/**
 * Inbox — the triage table for raw/refined sparks.
 *
 * Sparks land here from intake (the idea miner, GitHub, manual capture). The
 * operator triages: promote one into a workspace, soft-delete it, or multi-select
 * several and combine them into a single workspace. Only promoted (accepted)
 * ideas become workspaces — the drawer no longer lists every idea.
 */

import { Badge, Button, Empty, type Status } from "@protolabsai/ui/primitives";
import { useEffect } from "react";

import type { Idea } from "../lib";
import { useCockpit } from "../store";

function statusBadge(s?: string): Status {
  return s === "refined" ? "info" : "neutral";
}

export function Inbox() {
  const inbox = useCockpit((s) => s.inbox);
  const sel = useCockpit((s) => s.inboxSel);
  const loading = useCockpit((s) => s.loading);
  const load = useCockpit((s) => s.loadInbox);
  const toggle = useCockpit((s) => s.toggleInboxSel);
  const clearSel = useCockpit((s) => s.clearInboxSel);
  const promote = useCockpit((s) => s.promoteToWorkspace);
  const kill = useCockpit((s) => s.killSpark);
  const combine = useCockpit((s) => s.combineSelected);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = inbox.filter((i) => sel.has(i.id));

  return (
    <div className="board-wrap">
      <div className="board-head">
        <strong>Inbox</strong>
        <span style={{ color: "var(--pl-color-fg-muted)" }}>{inbox.length} sparks to triage</span>
        <span style={{ marginLeft: "auto" }}>
          <Button onClick={() => void load()} title="refresh">
            ↻
          </Button>
        </span>
      </div>

      {selected.length > 0 ? (
        <div className="inbox-bulk">
          <span>{selected.length} selected</span>
          {selected.length >= 2 ? (
            <Button variant="primary" disabled={loading} onClick={() => void combine()}>
              ⧉ Combine into one workspace
            </Button>
          ) : (
            <Button variant="primary" disabled={loading} onClick={() => void promote(selected[0])}>
              ▸ Promote to workspace
            </Button>
          )}
          <Button disabled={loading} onClick={() => void Promise.all(selected.map((i) => kill(i.id)))}>
            Delete
          </Button>
          <Button onClick={clearSel}>Clear</Button>
        </div>
      ) : null}

      <div className="board-scroll">
        {inbox.length === 0 ? (
          <Empty>{loading ? "Loading the inbox…" : "No sparks to triage. New ideas from intake land here."}</Empty>
        ) : (
          <table className="inbox-table">
            <tbody>
              {inbox.map((idea: Idea) => (
                <tr key={idea.id} className={sel.has(idea.id) ? "inbox-row inbox-row--sel" : "inbox-row"}>
                  <td className="inbox-cell-check">
                    <input type="checkbox" checked={sel.has(idea.id)} onChange={() => toggle(idea.id)} />
                  </td>
                  <td className="inbox-cell-main">
                    <div className="inbox-title">
                      <span className="ws-title">{idea.title || "(untitled)"}</span>
                      <Badge status={statusBadge(idea.idea_status)}>{idea.idea_status}</Badge>
                    </div>
                    {idea.summary ? <p className="inbox-summary">{idea.summary}</p> : null}
                    {idea.source ? <span className="inbox-source">{idea.source}</span> : null}
                  </td>
                  <td className="inbox-cell-actions">
                    <Button variant="primary" disabled={loading} onClick={() => void promote(idea)}>
                      ▸ Promote
                    </Button>
                    <Button disabled={loading} onClick={() => void kill(idea.id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
