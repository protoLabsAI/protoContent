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
- **A workspace per idea→content chain**, all synced, in a left slide-out drawer.
- **Stage tabs gated by the pipeline's own gates** — you can't open Draft until
  the outline is locked, can't open Cuts until the draft is reviewed.
- **The fleet inline** — agents fill the next stage when you pass a gate; their
  verdicts surface as review panels; an ask-cindi overlay polishes language toward
  the brand on demand.

The elegant part: **almost none of this is new backend.** The pipeline, the
gates, the agent edges, the verdicts — all built. The Cockpit is a thin operator
layer over the substrate. It sets a status; the `afterChange` hooks do the rest.

## The mental model

```
Drawer (left)            Workspace (a synced idea→content chain)
┌───────────────┐        ┌────────────────────────────────────────────┐
│ ▸ Workspace A │        │  Idea │ Outline │ Draft │ Cuts │ Publish     │  ← stage tabs
│ ▸ Workspace B │◀────▶  ├────────────────────────────────────────────┤
│ ▸ Workspace C │        │                                            │
│   + new       │        │   [ TipTap editor for the active stage ]   │
└───────────────┘        │                                            │
                         │   [ review panel: content_review verdict ] │
                         │   [ gate button: ▸ Lock outline ]          │
                         └────────────────────────────────────────────┘
                                  ⌘K → ask cindi/jon (on-voice polish)
```

- **A workspace = one `Idea` and its downstream chain** — the Outline it spawned,
  the Draft, the Cuts, the Publication. Resolved through the Payload relationships
  we already have (`Outline.idea`, `Cut.draft`, `Publication.cut`). The drawer
  lists every chain; selecting one opens its workspace.
- **A stage tab = a pipeline collection** — Idea, Outline, Draft, Cuts, Publish.
  Each tab edits the corresponding Payload document(s).
- **A gate = a pipeline human gate.** The tabs unlock in order, exactly mirroring
  the pipeline: `refined → promoted` unlocks Outline, `outline locked` unlocks
  Draft, `draft reviewed → locked` unlocks Cuts, `cut approved` unlocks Publish.
- **The agents fill the gaps.** Pass a gate and the agentHook fires: promote →
  `outline_gen` writes the Outline tab; lock the outline → `draft_gen` writes the
  Draft tab; lock the draft → `cut_gen` fills the Cuts tab. The human edits, gates,
  and steers; the tabs populate themselves.

## UX walkthrough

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

### The editor (mirror the notes view exactly)
TipTap, identical config to `protoMaker apps/ui/.../tiptap-editor.tsx`:
- StarterKit + Placeholder, Link, Underline, Highlight, TaskList/TaskItem.
- **GhostText** AI inline completion (streamed).
- **SlashCommands** via Tippy (`/` menu) — plus pipeline-specific commands
  (`/tighten`, `/on-voice`, `/cut-for <surface>`) that call cindi.
- 500ms debounced autosave → PATCH the Payload doc. Optimistic.
- A read/write toggle so you can mark sections agent-editable, same as notes.

### Ask cindi/jon — the ⌘K overlay
Reuse the ask-ava pattern wholesale (`chat-modal.tsx` + `chat-session-slot.tsx`):
an always-mounted, CSS-hidden centered modal, `useChat()` + `DefaultChatTransport`
over SSE, session pool for background streaming. Two changes:
- **Different backend.** Point the transport at a cockpit `/api/chat` that proxies
  to **jon over A2A** (the fleet endpoint we wired), `skillHint` chosen per intent:
  a conversational `content` turn for "make this more brand-driven," or the
  structured `content_review` for an on-demand check. cindi is jon's writer
  subagent — same fleet, same auth (`X-API-Key`).
- **Selection-aware.** Select text in the editor → a floating "✦ ask cindi" action
  (tighten / make on-voice / rewrite for surface) sends the selection + the active
  surface as context, streams the rewrite back, and offers replace/insert. This is
  the "improve language to be more brand-driven" loop.

The overlay also pulls **live voice context** (the studio-brand MCP) so cindi's
suggestions are grounded in the current locked voice — not its pretraining.

## Architecture

### Stack — mirror protoMaker
A new app, `apps/cockpit/`, in this repo (it drives this repo's pipeline + Payload):
- **TanStack Router** (file-based), **Zustand** (persisted workspace/editor state),
  **TanStack Query** (Payload data), **@ai-sdk/react** (the ask-cindi stream).
- **@protolabsai/ui** + Tailwind + the design tokens — same component library, so
  it's on-brand for free and matches protoMaker visually.
- **PWA**: the `manifest.webmanifest` + `use-pwa` service-worker pattern, installable.

### Data flow — the Cockpit is thin
```
editor edit        → debounced PATCH /api/<collection>/:id   (Payload REST)
pass a gate        → PATCH status (promote / lock / approve)
                       → Payload afterChange agentHook fires (already built)
                       → agent writes the next doc / verdict
poll / SSE         → TanStack Query revalidates → the next tab populates
ask cindi (⌘K)     → /api/chat → A2A to jon → SSE rewrite back
```
The cockpit issues Payload writes as the **operator** (a scoped API key). It does
*not* re-implement any pipeline logic — the gates it exposes are the same status
transitions the hooks already watch. Build the windshield; the engine exists.

### Why this falls out cleanly
Everything the cockpit needs already exists:
- the **collections + relationships** (the chain),
- the **status state machines** (the gates),
- the **agent edges** (auto-fill + verdicts),
- the **fleet over A2A** (ask-cindi),
- the **voice MCP** (grounding),
- the **design system** (the look).

The cockpit is composition, not new infrastructure.

## Build phases
1. **Scaffold** `apps/cockpit/` from the protoMaker UI shell (router, Zustand, query,
   @protolabsai/ui, PWA). Auth as operator.
2. **Drawer + sync** — list idea→chains from Payload, open a workspace.
3. **Stage tabs + gates** — the five tabs, gate-locked, each editing its Payload
   doc; the gate buttons PATCH status. (The agents already respond.)
4. **The editor** — port the TipTap notes setup; autosave to Payload.
5. **Review panels** — surface `content_review` / `cut_review` verdicts + findings
   inline; re-review on edit.
6. **Ask cindi** — port the ⌘K overlay, repoint the transport at jon/A2A, add the
   selection action + the voice-grounded polish.
7. **PWA polish** — offline-tolerant drafts, install, background sync.

## Open questions
- **Real-time vs. poll.** Start with TanStack Query polling for the agent fill-ins;
  a Payload SSE/websocket feed is a later upgrade (agents are seconds-slow, polling
  is fine).
- **Editor source of truth.** Drafts are Lexical in Payload; protoMaker's editor is
  TipTap (HTML). Either convert at the boundary (we already have `plainToLexical` /
  `richTextToPlain`) or store the cockpit's TipTap HTML and render Lexical for the
  public site. Lean: keep Payload Lexical canonical, convert at save/load.
- **Where ask-cindi runs.** A cockpit `/api/chat` proxy to jon's A2A (clean, reuses
  the SSE UI) vs. calling A2A from the browser (needs the key client-side — no).
  The proxy wins.
- **Multi-operator.** The drawer is per-operator today; sharing/locking a workspace
  is a later concern (story.md's two-dark-factory model).

## See also
- [agent-native-pipeline.md](agent-native-pipeline.md) — the substrate the Cockpit drives.
- protoMaker `apps/ui/src/components/views/notes-view/` — the editor to port.
- protoMaker `apps/ui/src/components/views/chat-overlay/` — the ask-cindi overlay to port.
