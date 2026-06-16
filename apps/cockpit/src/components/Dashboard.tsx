import { Badge, Button, Empty, type Status } from "@protolabsai/ui/primitives";
import { Board, BoardCard, BoardColumn } from "@protolabsai/ui/navigation";
import { useEffect } from "react";

import { BOARD_COLUMNS, type BoardCard as Card } from "../lib";
import { useCockpit } from "../store";

function verdictStatus(v?: string | null): Status {
  if (v === "pass") return "success";
  if (v === "changes_requested") return "warning";
  if (v === "error") return "error";
  return "neutral";
}

function ChainCard({ card }: { card: Card }) {
  const open = useCockpit((s) => s.openWorkspace);
  return (
    <BoardCard onClick={() => void open(card.idea)}>
      <span className="ws-title">{card.idea.title || "(untitled)"}</span>
      <span className="board-card-meta">
        {card.verdict ? <Badge status={verdictStatus(card.verdict)}>{card.verdict.replace("_", " ")}</Badge> : null}
        {card.cuts > 0 ? (
          <Badge>
            {card.cuts} cut{card.cuts > 1 ? "s" : ""}
          </Badge>
        ) : null}
      </span>
    </BoardCard>
  );
}

export function Dashboard() {
  const board = useCockpit((s) => s.board);
  const load = useCockpit((s) => s.loadBoard);
  const loading = useCockpit((s) => s.loading);

  useEffect(() => {
    void load();
  }, [load]);

  if (!board) {
    return <Empty>{loading ? "Loading the board…" : "Connect with an operator key to see the board."}</Empty>;
  }

  const total = BOARD_COLUMNS.reduce((n, c) => n + board[c.id].length, 0);

  return (
    <div className="board-wrap">
      <div className="board-head">
        <strong>Overview</strong>
        <span style={{ color: "var(--pl-color-fg-muted)" }}>{total} content chains in flight</span>
        <span style={{ marginLeft: "auto" }}>
          <Button onClick={() => void load()} title="refresh">
            ↻
          </Button>
        </span>
      </div>
      <div className="board-scroll">
        <Board>
          {BOARD_COLUMNS.map((col) => (
            <BoardColumn key={col.id} title={col.label} count={board[col.id].length}>
              {board[col.id].length === 0 ? (
                <span className="board-empty">—</span>
              ) : (
                board[col.id].map((card) => <ChainCard key={card.idea.id} card={card} />)
              )}
            </BoardColumn>
          ))}
        </Board>
      </div>
    </div>
  );
}
