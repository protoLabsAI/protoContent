# The Content Cockpit — design

> A PWA to drive the agent-native content pipeline. The operator works ideas →
> blogs in a real editor; the pipeline and the fleet do the heavy lifting between
> human gates. One synced workspace per idea→content chain.

## The idea

We built a pipeline that drives itself up to human gates (see
[agent-native-pipeline.md](agent-native-pipeline.md)). What it's missing is a
windshield. The admin UI is a database; the agents run in the dark; advancing a
gate means editing a status dropdown. The Cockpit is the human-facing front of
that pipeline:

- **A real editor** (TipTap, same setup as protoMaker's notes view) for the work
  that's actually writing — ideas, outlines, drafts.
- **An inbox** — raw/refined sparks (from the miner, intake, manual capture) you
  triage: promote one into a workspace, soft-delete it, or multi-select several
  and combine them into one. Only what you accept becomes a workspace.
- **A workspace per accepted idea→content chain**, all synced, in a left drawer.
- **Stage tabs gated by the pipeline's own gates** — you can't open Draft until
  the outline is locked, can't open Cuts until the draft is reviewed.
- **The fleet inline** — agents fill the next stage when you pass a gate; their
  verdicts surface as review panels; and you can **highlight any chunk of text and
  prompt an agent to rewrite it in place** toward the brand (the notes bubble menu).
- **An overview board** — every content chain at a glance, in a kanban by stage,
  so you can see where all of it is without opening anything.

The elegant part: **almost none of this is new backend.** The pipeline, the
gates, the agent edges, the verdicts — all built. The Cockpit is a thin operator
layer over the substrate. It sets a status; the `afterChange` hooks do the rest.

## The mental model

```
Drawer (left)            Workspace (a synced idea→content chain)
┌───────────────┐        ┌────────────────────────────────────────────┐
│ ⊞ Overview    │        │  Idea │ Outline │ Draft │ Cuts │ Publish     │  ← stage tabs
│ ⬚ Inbox  (5)  │        ├────────────────────────────────────────────┤
│ ▸ Workspace A │◀────▶  │                                            │
│ ▸ Workspace B │        │   [ TipTap editor — / for commands, select │
│ ▸ Workspace C │        │     text → bubble menu → ✦ on-voice ]      │
│   + new       │        │   [ review panel: content_review verdict ] │
└───────────────┘        │   [ gate button: ▸ Lock outline ]          │
                         └────────────────────────────────────────────┘
  ⊞ Overview = a kanban of every chain by stage.  ⬚ Inbox = sparks to triage.
```

- **The inbox = untriaged sparks** (`raw` + `refined`). You promote one to a
  workspace (→ `accepted`), soft-delete it (→ `killed`), or combine several into
  one. Sparks are not workspaces until you accept them.
- **A workspace = one accepted `Idea` and its downstream chain** — the Outline it
  spawned, the Draft, the Cuts, the Publication. Resolved through the Payload
  relationships we already have (`Outline.idea`, `Cut.draft`, `Publication.cut`).
  The drawer lists accepted chains; selecting one opens its workspace.
- **A stage tab = a pipeline collection** — Idea, Outline, Draft, Cuts, Publish.
  Each tab edits the corresponding Payload document(s).
- **A gate = a pipeline human gate.** The tabs unlock in order, exactly mirroring
  the pipeline: `accepted → promoted` unlocks Outline, `outline locked` unlocks
  Draft, `draft reviewed → locked` unlocks Cuts, `cut approved` unlocks Publish.
- **The agents fill the gaps.** Pass a gate and the agentHook fires: promote →
  `outline_gen` writes the Outline tab; lock the outline → `draft_gen` writes the
  Draft tab; lock the draft → `cut_gen` fills the Cuts tab. The human edits, gates,
  and steers; the tabs populate themselves.

## UX walkthrough

### The overview board (the dashboard)
The landing view: **where all the content is, at a glance.** A kanban board with a
column per pipeline stage — Idea · Outline · Draft · Cuts · Scheduled · Published —
and every content chain as a card in the column it's currently at. Each card shows
its title, its latest voice verdict, and a cut count; clicking it opens that
workspace. A header counts the chains in flight. (It joins the five pipeline
collections in ~5 queries and places each chain at its furthest-progressed stage.)
The `⊞ Overview` item at the top of the drawer returns here from any workspace.
A scheduled/published timeline lane (the Gantt half of "Gantt or combo board") is
a clean follow-on — the board is the first cut.

### The inbox (triage)
Sparks land `raw` and the `idea_refine` agent can auto-advance them to `refined`
("ready to promote"). Both sit in the **inbox** — a table reached from `⬚ Inbox`
in the drawer (with a count badge). Per row: **Promote** (→ a workspace) or
**Delete** (soft-kill — recoverable, gone from inbox + board). Checkbox
multi-select adds a bulk bar: **Combine** several sparks into one workspace (the
merged idea stitches each spark's title + summary, records provenance in
`source`, and soft-kills the originals). The pipeline gained one status for this:

```
raw → refined → accepted (in a workspace) → promoted (outline_gen) → killed
└──────── inbox ────────┘ └────────── workspaces / board ──────────┘
```

`accepted` is "in a workspace, outline still gated" — promoting doesn't auto-run
the outline; you still hit the generate-outline gate inside (accepted → promoted).
No hook fires on `accepted`. Hand-created ideas (drawer "+") skip the inbox and
land `accepted` directly.

### The left drawer — workspaces
- Slide-out drawer (the one structural difference from protoMaker's horizontal
  tabs — workspaces are the top-level unit, so they get the persistent left rail).
- Each row: the idea title, a stage pill (`raw` · `outline` · `draft` · `review`
  · `cut` · `live`), and a status dot (clean / changes-requested / agent-working).
- `+ New` mints a fresh Idea (a new chain). Search/filter at the top.
- Synced: backed by the Payload `ideas` collection + the resolved chain. Real-time
  enough via TanStack Query polling (or a thin SSE feed later).

### The stage tabs — editor + gate
- **Idea tab:** title + summary + raw notes (TipTap). When you have enough, hit
  **Refine** — `idea_refine` runs, the refinement panel shows the sharpened
  summary / angle / §3 audience-fit, and the **Promote** gate appears.
- **Outline tab** (unlocks on promote): the structured outline — thesis, opening
  move, beats, closing, surface. Auto-written by `outline_gen`; editable. **Lock
  outline** gate.
- **Draft tab** (unlocks on outline lock): the full prose in the editor, auto-
  written by `draft_gen`. The **content_review** verdict shows as a review panel
  (pass → the **Lock draft** gate lights up; changes_requested → findings listed
  inline against the text). Re-review on edit.
- **Cuts tab** (unlocks on draft lock): one sub-panel per Cut that `cut_gen`
  produced, each with its surface badge, the editor, and its `cut_review` verdict.
  **Approve** per cut (the publish gate).
- **Publish tab:** the calendar view — scheduled/published, the Postiz status,
  backdating. On publish, `corpus_capture` runs silently.

### The editor (mirror the notes view)
TipTap, modeled on `protoMaker apps/ui/.../tiptap-editor.tsx`:
- ✅ StarterKit + Placeholder; debounced autosave → PATCH the Payload doc
  (plaintext round-tripped to the draft pipeline's Lexical at the boundary).
- ✅ The **bubble-menu inline rewrite** (below) — the editor's payoff.
- *Later:* **GhostText** inline completion (`/api/ai/complete` is ready) and
  **SlashCommands** via Tippy (`/` menu) — plus pipeline-specific commands
  (`/tighten`, `/on-voice`, `/cut-for <surface>`). Link/Underline/Highlight/Task
  marks and a read/write toggle ride along when the body goes rich-text.

### Inline AI — highlight a chunk, prompt an agent (the notes bubble menu)
**Not a ⌘K modal — the notes editor's inline action.** This is the protoMaker
notes pattern: select a span of text, a floating bubble menu appears, you pick an
action (or type a prompt), and the agent rewrites *that selection in place*. It
lives in the editor, on the text, where you're working — not in a popover.

- **Trigger:** select text → TipTap `BubbleMenu` floats over the selection with
  presets — **Sharpen**, **Tighten**, **On-voice**, **Expand** — plus a free prompt
  box ("…make this punchier").
- **Flow:** the selection + the stage's surface (`blog-opening` for the draft) POST
  to Payload's **`/api/ai/rewrite`**. The rewrite comes back and replaces the
  selection **in place** (`insertContentAt`); the prompt clears. No leaving the
  text, no modal. Errors surface in the bubble, the selection is left untouched.
- **Grounded:** the endpoint renders the **system prompt from the live voice DB**
  for that surface (the same specs cindi drafts against) and calls the gateway —
  so the rewrite tracks the *current locked voice*, not the model's pretraining —
  and banks the original→rewrite as an ai-draft/human-edited corpus pair.

This is the "improve language to be more brand-driven" loop, exactly: highlight →
prompt → in-place rewrite. (Slash-command generate and ghost-text autocomplete ride
the sibling `/api/ai/generate` + `/api/ai/complete` endpoints — server-ready, a
later wiring pass.)

## Architecture

### Stack — mirror protoMaker
A new app, `apps/cockpit/`, in this repo (it drives this repo's pipeline + Payload):
- **Vite 6 + React 19 + Zustand** (workspace/board/chain state). A thin `lib.ts`
  fetch client talks to Payload's REST API directly — the cockpit is small enough
  that TanStack Router/Query would be more ceremony than it earns; the store is the
  cache and `view` is the router.
- **@protolabsai/ui** + **@protolabsai/design** tokens — the same component library,
  on-brand for free and visually matched to protoMaker. The board and stage tabs
  surfaced reusable primitives, so `Tabs`, `Board`/`BoardColumn`/`BoardCard`, and
  `Field` were contributed **back** to `@protolabsai/ui` rather than living here.
- **PWA**: `vite-plugin-pwa` generates the manifest + service worker; installable.

### Data flow — the Cockpit is thin
```
editor edit        → debounced PATCH /api/<collection>/:id   (Payload REST)
pass a gate        → PATCH status (promote / lock / approve)
                       → Payload afterChange agentHook fires (already built)
                       → agent writes the next doc / verdict
gate → refresh     → store re-fetches the chain → the next tab populates
select → rewrite   → highlight text → bubble menu → POST /api/ai/rewrite
                       → voice prompt (rendered from the live voice DB) + gateway
                       → rewrite in place (+ stashes an ai-draft/human-edited pair)
```
The cockpit issues Payload writes as the **operator** (a scoped API key). It does
*not* re-implement any pipeline logic — the gates it exposes are the same status
transitions the hooks already watch. Build the windshield; the engine exists.

### Why this falls out cleanly
Everything the cockpit needs already exists:
- the **collections + relationships** (the chain),
- the **status state machines** (the gates),
- the **agent edges** over A2A (auto-fill + verdicts),
- the **voice-AI endpoints** (`/api/ai/rewrite|generate|complete` — the inline rewrite),
- the **voice MCP / voice DB** (grounding),
- the **design system** (the look).

The cockpit is composition, not new infrastructure.

## Build phases
1. ✅ **Scaffold** `apps/cockpit/` (Vite + React 19 + Zustand + @protolabsai/ui +
   vite-plugin-pwa). Auth as operator (key in localStorage).
2. ✅ **Drawer + sync** — list idea→chains from Payload, open a workspace.
3. ✅ **Stage tabs + gates** — the five tabs, gate-locked, each editing its Payload
   doc; the gate buttons PATCH status. (The agents already respond.)
4. ✅ **Overview board** — the dashboard kanban: every chain placed at its furthest
   stage, click a card to open its workspace. The landing view.
5. ✅ **Review panels** — surface `content_review` / `cut_review` verdicts + findings
   inline; re-review on edit.
6. ✅ **The editor** — TipTap (StarterKit + Placeholder) on the draft body; plaintext
   round-trips through the draft pipeline's Lexical at the boundary (`textToHtml` in,
   `textToLexical` out); debounced autosave; lazy-loaded so the board stays light.
7. ✅ **Inline AI rewrite** — the notes **bubble menu**: highlight a chunk, hit a
   preset or type an instruction, the rewrite lands *in place* (not a ⌘K modal).
   Transport is the existing **`POST /api/ai/rewrite`** — voice prompt rendered from
   the live voice DB + the gateway, key server-side, and it banks the
   ai-draft/human-edited pair to the corpus. *This is the editor's payoff.*
8. ✅ **Notes-AI rest** — ghost-text autocomplete (`/api/ai/complete`, Tab to accept)
   and the slash-command `/` palette (`/api/ai/generate`). Formatting commands are
   omitted on purpose: the body round-trips as plaintext, so marks wouldn't survive.
9. ✅ **Inbox** — raw/refined triage table; promote/delete/combine into workspaces
   (the `accepted` status). The drawer + board show accepted chains only.
10. ✅ **PWA polish** — installable manifest + maskable icon, app-shell precache, an
    offline indicator. *Deferred:* offline-tolerant write queue (drafts/gates while
    offline) is a real feature, not polish — a later pass.

**Still open (post-v0.3.0):** rich-text body marks (needs a Lexical round-trip
that preserves marks — plaintext is the safe default today); an offline write
queue; a scheduled/published **timeline lane** (the Gantt half) over the board.

## Open questions
- **Real-time vs. poll.** Start with TanStack Query polling for the agent fill-ins;
  a Payload SSE/websocket feed is a later upgrade (agents are seconds-slow, polling
  is fine).
- **Editor source of truth.** Drafts are Lexical in Payload; protoMaker's editor is
  TipTap (HTML). Either convert at the boundary (we already have `plainToLexical` /
  `richTextToPlain`) or store the cockpit's TipTap HTML and render Lexical for the
  public site. Lean: keep Payload Lexical canonical, convert at save/load.
- **Where the inline rewrite runs.** Settled: Payload's existing `POST /api/ai/rewrite`
  — a direct, voice-grounded gateway call (the prompt is rendered from the live voice
  DB, the same specs cindi drafts against). For an interactive editor that's the
  latency-correct path; the heavyweight async pipeline edges still route through
  jon/A2A. The key stays server-side either way.
- **Multi-operator.** The drawer is per-operator today; sharing/locking a workspace
  is a later concern (story.md's two-dark-factory model).

## See also
- [agent-native-pipeline.md](agent-native-pipeline.md) — the substrate the Cockpit drives.
- protoMaker `apps/ui/src/components/views/notes-view/{tiptap-editor,ai-bubble-menu}.tsx`
  — the editor + bubble menu this is modeled on.
- `apps/payload/src/endpoints/ai.ts` — the `/api/ai/{rewrite,generate,complete}` surface
  the inline AI rides.
