import { type ReactNode, useState } from "react";

import { type Cut, lexicalToText, STAGES, type Stage, unlockedStages } from "../lib";
import { useCockpit } from "../store";

function Review({ verdict, summary }: { verdict?: string | null; summary?: string | null }) {
  if (!verdict) return null;
  return (
    <div className="review">
      <div className="review-head">
        <span className={`verdict ${verdict}`}>{verdict.replace("_", " ")}</span>
        <span style={{ color: "var(--muted)" }}>voice review</span>
      </div>
      {summary ? <p>{summary}</p> : null}
    </div>
  );
}

/** A plain text field bound to debounced save. */
function Field({
  label,
  value,
  tall,
  multiline,
  onChange,
  readOnly,
}: {
  label: string;
  value: string;
  tall?: boolean;
  multiline?: boolean;
  onChange?: (v: string) => void;
  readOnly?: boolean;
}) {
  const [v, setV] = useState(value);
  const common = {
    value: v,
    readOnly,
    onChange: (e: { target: { value: string } }) => {
      setV(e.target.value);
      onChange?.(e.target.value);
    },
  };
  return (
    <div className={`field${tall ? " tall" : ""}`}>
      <label>{label}</label>
      {multiline ? <textarea {...common} /> : <input {...common} />}
    </div>
  );
}

export function Workspace() {
  const chain = useCockpit((s) => s.chain);
  const stage = useCockpit((s) => s.stage);
  const setStage = useCockpit((s) => s.setStage);
  const gate = useCockpit((s) => s.gate);
  const save = useCockpit((s) => s.saveField);
  const loading = useCockpit((s) => s.loading);

  if (!chain) {
    return <div className="empty">Pick a workspace, or add one. Each is an idea and its content chain.</div>;
  }

  const unlocked = unlockedStages(chain);
  const { idea, outline, draft, cuts } = chain;

  const panels: Record<Stage, ReactNode> = {
    idea: (
      <>
        <Field label="Title" value={idea.title ?? ""} onChange={(v) => save("ideas", idea.id, { title: v })} />
        <Field
          label="Summary"
          value={idea.summary ?? ""}
          multiline
          onChange={(v) => save("ideas", idea.id, { summary: v })}
        />
        <Review verdict={idea.refine_recommendation} summary={idea.refine_summary} />
        <div className="gatebar">
          <button className="btn primary" disabled={loading || idea.idea_status === "promoted"} onClick={() => void gate("ideas", idea.id, { idea_status: "promoted" })}>
            ▸ Promote (generate outline)
          </button>
          <span className="hint">Promoting runs outline_gen.</span>
        </div>
      </>
    ),
    outline: outline ? (
      <>
        <Field label="Thesis" value={outline.thesis ?? ""} multiline onChange={(v) => save("outlines", outline.id, { thesis: v })} />
        <Field label="Opening move" value={outline.opening_move ?? ""} multiline onChange={(v) => save("outlines", outline.id, { opening_move: v })} />
        <Field
          label="Beats (one per line)"
          value={(outline.beats ?? []).map((b) => b.title ?? "").join("\n")}
          multiline
          tall
          onChange={(v) => save("outlines", outline.id, { beats: v.split("\n").filter(Boolean).map((title) => ({ title })) })}
        />
        <Field label="Closing turn" value={outline.closing_turn ?? ""} multiline onChange={(v) => save("outlines", outline.id, { closing_turn: v })} />
        <div className="gatebar">
          <button className="btn primary" disabled={loading || outline.outline_status === "locked"} onClick={() => void gate("outlines", outline.id, { outline_status: "locked" })}>
            ▸ Lock outline (write draft)
          </button>
          <span className="hint">Locking runs draft_gen.</span>
        </div>
      </>
    ) : (
      <div className="empty">Promote the idea to generate an outline.</div>
    ),
    draft: draft ? (
      <>
        <Field label="Title" value={draft.title ?? ""} onChange={(v) => save("drafts", draft.id, { title: v })} />
        <Field label="Body (read-only here — full editor is the TipTap phase)" value={lexicalToText(draft.body).trim()} multiline tall readOnly />
        <Review verdict={draft.review_verdict} summary={draft.review_summary} />
        <div className="gatebar">
          <button className="btn primary" disabled={loading || draft.draft_status === "locked"} onClick={() => void gate("drafts", draft.id, { draft_status: "locked" })}>
            ▸ Lock draft (fan into cuts)
          </button>
          <span className="hint">Locking runs cut_gen.</span>
        </div>
      </>
    ) : (
      <div className="empty">Lock the outline to write the draft.</div>
    ),
    cuts:
      cuts.length > 0 ? (
        <>
          {cuts.map((cut: Cut) => (
            <div className="cut" key={cut.id}>
              <div className="cut-head">
                <span className="surface-badge">
                  {typeof cut.surface === "object" && cut.surface
                    ? (cut.surface as { surface_id?: string }).surface_id ?? "surface"
                    : "surface"}
                </span>
                <strong>{cut.title}</strong>
              </div>
              <Field label="Content" value={cut.content ?? ""} multiline onChange={(v) => save("cuts", cut.id, { content: v })} />
              <Review verdict={cut.review_verdict} summary={cut.review_summary} />
              <div className="gatebar">
                <button className="btn" disabled={loading || cut.cut_status !== "drafted"} onClick={() => void gate("cuts", cut.id, { cut_status: "approved" })}>
                  ▸ Approve (schedule)
                </button>
              </div>
            </div>
          ))}
        </>
      ) : (
        <div className="empty">Lock the draft to fan it into per-surface cuts.</div>
      ),
    publish: <div className="empty">The calendar / publish view is a later phase. Approved cuts schedule via Postiz.</div>,
  };

  return (
    <>
      <div className="tabs">
        {STAGES.map((s) => (
          <button
            key={s.id}
            className={`tab${stage === s.id ? " active" : ""}`}
            disabled={!unlocked[s.id]}
            onClick={() => setStage(s.id)}
          >
            {s.label}
            {!unlocked[s.id] ? <span className="lock">🔒</span> : null}
          </button>
        ))}
      </div>
      <div className="stage">{panels[stage]}</div>
    </>
  );
}
