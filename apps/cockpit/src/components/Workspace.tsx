import { Badge, Button, Card, Empty, type Status } from "@protolabsai/ui/primitives";
import { Tabs } from "@protolabsai/ui/navigation";
import { Field } from "@protolabsai/ui/forms";
import { lazy, type ReactNode, Suspense, useState } from "react";

import { type Cut, lexicalToText, STAGES, type Stage, textToLexical, unlockedStages } from "../lib";
import { useCockpit } from "../store";

// TipTap is heavy (~350kb); only pull it when a draft is actually open.
const Editor = lazy(() => import("./Editor").then((m) => ({ default: m.Editor })));

/** The long-form register the draft is written in (matches the draft_gen surface). */
const DRAFT_SURFACE = "blog-opening";

function verdictStatus(v?: string | null): Status {
  if (v === "pass") return "success";
  if (v === "changes_requested") return "warning";
  if (v === "error") return "error";
  return "neutral";
}

/** A Field that holds its edit state locally and reports changes (for debounced save). */
function EditableField({
  label,
  initial,
  multiline,
  onSave,
}: {
  label: string;
  initial: string;
  multiline?: boolean;
  onSave: (v: string) => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <Field
      label={label}
      multiline={multiline}
      value={v}
      onValueChange={(nv) => {
        setV(nv);
        onSave(nv);
      }}
    />
  );
}

function Review({ verdict, summary }: { verdict?: string | null; summary?: string | null }) {
  if (!verdict) return null;
  return (
    <Card>
      <div className="review-row">
        <Badge status={verdictStatus(verdict)}>{verdict.replace("_", " ")}</Badge>
        <span style={{ color: "var(--pl-color-fg-muted)", fontSize: 12 }}>voice review</span>
      </div>
      {summary ? <p style={{ margin: "8px 0 0", color: "var(--pl-color-fg-muted)", lineHeight: 1.5 }}>{summary}</p> : null}
    </Card>
  );
}

export function Workspace() {
  const chain = useCockpit((s) => s.chain);
  const stage = useCockpit((s) => s.stage);
  const setStage = useCockpit((s) => s.setStage);
  const gate = useCockpit((s) => s.gate);
  const save = useCockpit((s) => s.saveField);
  const loading = useCockpit((s) => s.loading);
  const generating = useCockpit((s) => s.generating);

  if (!chain) {
    return <Empty>Pick a workspace, or add one — each is an idea and its content chain.</Empty>;
  }

  const unlocked = unlockedStages(chain);
  const { idea, outline, draft, cuts } = chain;
  const tabItems = STAGES.map((s) => ({ id: s.id, label: s.label, disabled: !unlocked[s.id], locked: !unlocked[s.id] }));

  const panels: Record<Stage, ReactNode> = {
    idea: (
      <>
        <EditableField key={`i-title-${idea.id}`} label="Title" initial={idea.title ?? ""} onSave={(v) => save("ideas", idea.id, { title: v })} />
        <EditableField key={`i-sum-${idea.id}`} label="Summary" multiline initial={idea.summary ?? ""} onSave={(v) => save("ideas", idea.id, { summary: v })} />
        <Review verdict={idea.refine_recommendation} summary={idea.refine_summary} />
        <div className="gatebar">
          <Button variant="primary" disabled={loading || idea.idea_status === "promoted"} onClick={() => void gate("ideas", idea.id, { idea_status: "promoted" })}>
            ▸ Promote (generate outline)
          </Button>
          <span className="hint">Promoting runs outline_gen.</span>
        </div>
      </>
    ),
    outline: outline ? (
      <>
        <EditableField key={`o-th-${outline.id}`} label="Thesis" multiline initial={outline.thesis ?? ""} onSave={(v) => save("outlines", outline.id, { thesis: v })} />
        <EditableField key={`o-op-${outline.id}`} label="Opening move" multiline initial={outline.opening_move ?? ""} onSave={(v) => save("outlines", outline.id, { opening_move: v })} />
        <EditableField
          key={`o-be-${outline.id}`}
          label="Beats (one per line)"
          multiline
          initial={(outline.beats ?? []).map((b) => b.title ?? "").join("\n")}
          onSave={(v) => save("outlines", outline.id, { beats: v.split("\n").filter(Boolean).map((title) => ({ title })) })}
        />
        <EditableField key={`o-cl-${outline.id}`} label="Closing turn" multiline initial={outline.closing_turn ?? ""} onSave={(v) => save("outlines", outline.id, { closing_turn: v })} />
        <div className="gatebar">
          <Button variant="primary" disabled={loading || outline.outline_status === "locked"} onClick={() => void gate("outlines", outline.id, { outline_status: "locked" })}>
            ▸ Lock outline (write draft)
          </Button>
          <span className="hint">Locking runs draft_gen.</span>
        </div>
      </>
    ) : (
      <Empty>Promote the idea to generate an outline.</Empty>
    ),
    draft: draft ? (
      <>
        <EditableField key={`d-title-${draft.id}`} label="Title" initial={draft.title ?? ""} onSave={(v) => save("drafts", draft.id, { title: v })} />
        <div className="pl-field">
          <span className="pl-field__label">Body — select to rewrite · Tab to accept autocomplete</span>
          <Suspense fallback={<Field label="" multiline readOnly value={lexicalToText(draft.body).trim()} />}>
            <Editor
              key={`d-body-${draft.id}`}
              initialText={lexicalToText(draft.body).trim()}
              surface={DRAFT_SURFACE}
              locked={draft.draft_status === "locked"}
              onChange={(text) => save("drafts", draft.id, { body: textToLexical(text) })}
            />
          </Suspense>
        </div>
        <Review verdict={draft.review_verdict} summary={draft.review_summary} />
        <div className="gatebar">
          <Button variant="primary" disabled={loading || draft.draft_status === "locked"} onClick={() => void gate("drafts", draft.id, { draft_status: "locked" })}>
            ▸ Lock draft (fan into cuts)
          </Button>
          <span className="hint">Locking runs cut_gen.</span>
        </div>
      </>
    ) : (
      <Empty>Lock the outline to write the draft.</Empty>
    ),
    cuts:
      cuts.length > 0 ? (
        <>
          {cuts.map((cut: Cut) => (
            <Card key={cut.id}>
              <div className="cut-head">
                <Badge>
                  {typeof cut.surface === "object" && cut.surface ? (cut.surface as { surface_id?: string }).surface_id ?? "surface" : "surface"}
                </Badge>
                <strong>{cut.title}</strong>
              </div>
              <EditableField key={`c-${cut.id}`} label="Content" multiline initial={cut.content ?? ""} onSave={(v) => save("cuts", cut.id, { content: v })} />
              <Review verdict={cut.review_verdict} summary={cut.review_summary} />
              <div className="gatebar">
                <Button disabled={loading || cut.cut_status !== "drafted"} onClick={() => void gate("cuts", cut.id, { cut_status: "approved" })}>
                  ▸ Approve (schedule)
                </Button>
              </div>
            </Card>
          ))}
        </>
      ) : (
        <Empty>Lock the draft to fan it into per-surface cuts.</Empty>
      ),
    publish: <Empty>The publish calendar is a later phase. Approved cuts schedule via Postiz.</Empty>,
  };

  return (
    <>
      <div style={{ padding: "10px 16px 0" }}>
        <Tabs items={tabItems} active={stage} onSelect={(id) => setStage(id as Stage)} />
      </div>
      {generating ? <div className="generating">✦ The fleet is writing the next stage… it lands here when it's done (~½–2 min).</div> : null}
      <div className="stage">{panels[stage]}</div>
    </>
  );
}
