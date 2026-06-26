/**
 * Cockpit lib — the thin Payload client + the stage/gate model.
 *
 * The cockpit runs in two modes:
 *  - Standalone (default): a local-first operator tool that talks to the Payload
 *    REST API with the operator's key (held in localStorage on the operator's
 *    machine).
 *  - Plugin (VITE_PLUGIN, served as a protoAgent console view): every Payload/AI
 *    call is routed through the content-plugin proxy — `/api/plugins/content/
 *    payload/<path>` → Payload `/<path>` with the Payload key applied server-side
 *    — and authed by the console bearer that plugin-kit's `apiFetch` attaches.
 *    No operator key lives in the browser in this mode.
 */
import { apiFetch as pluginApiFetch } from "@protolabsai/ui/plugin-kit.js";

/** True when built/served as a protoAgent plugin view (Vite `--mode plugin` /
 *  `VITE_PLUGIN=1`). Env value is statically inlined, so the standalone branch
 *  tree-shakes the plugin path out entirely. */
export const IS_PLUGIN = Boolean(import.meta.env.VITE_PLUGIN);

// The content-plugin proxy base, prefixed in front of the cockpit's existing
// "/api/…" paths so e.g. `…/payload/api/ideas` → proxy → Payload `/api/ideas`.
const PLUGIN_BASE = "/api/plugins/content/payload";

// Plugin mode receives the console bearer asynchronously, via plugin-kit's
// postMessage handshake (main.tsx → initPluginView, resolved here through
// markPluginTokenReady). A view that fetches on mount can race ahead of that
// token landing: its first request would go out with no Authorization header,
// 401, and leave the board/inbox empty with no retry — the inbox panel, which
// is native to the console and already authed, loads fine, which is exactly the
// asymmetry operators saw. Gate plugin-mode requests on the token arriving, with
// a bounded fallback so a genuinely missing token degrades to a normal 401
// instead of hanging the UI.
let resolveToken: (() => void) | null = null;
const tokenReady: Promise<void> = IS_PLUGIN
  ? Promise.race([
      new Promise<void>((res) => {
        resolveToken = res;
      }),
      new Promise<void>((res) => setTimeout(res, 5000)),
    ])
  : Promise.resolve();

/** Signal (from the plugin-kit handshake in main.tsx) that the console bearer
 *  has arrived, releasing any data load that's waiting on auth. Idempotent. */
export function markPluginTokenReady(): void {
  resolveToken?.();
  resolveToken = null;
}

/** Fetch that, in plugin mode, waits for the console bearer then routes through
 *  plugin-kit's `apiFetch` (bearer auto-attached + slug-aware base); standalone
 *  keeps a plain same-origin fetch with the operator-key headers. */
async function req(url: string, init?: RequestInit): Promise<Response> {
  if (!IS_PLUGIN) return fetch(url, init);
  await tokenReady;
  return pluginApiFetch(url, init);
}

// ── minimal doc shapes (just what the cockpit reads/writes) ──────────────────
export interface Idea {
  id: string | number;
  title?: string;
  idea_status?: string;
  summary?: string | null;
  source?: string | null;
  createdAt?: string;
  refine_recommendation?: string | null;
  refine_summary?: string | null;
}
export interface Outline {
  id: string | number;
  title?: string;
  outline_status?: string;
  thesis?: string;
  opening_move?: string;
  closing_turn?: string;
  beats?: { title?: string; notes?: string }[];
}
export interface Draft {
  id: string | number;
  title?: string;
  draft_status?: string;
  body?: unknown;
  review_verdict?: string | null;
  review_summary?: string | null;
  review_findings?: unknown;
}
export interface Cut {
  id: string | number;
  title?: string;
  cut_status?: string;
  content?: string;
  surface?: unknown;
  review_verdict?: string | null;
  review_summary?: string | null;
}
export interface Chain {
  idea: Idea;
  outline?: Outline;
  draft?: Draft;
  cuts: Cut[];
}

// ── config (base URL + operator key in localStorage) ─────────────────────────
export function getConfig() {
  // Plugin mode: base is the proxy prefix, no operator key (the console bearer
  // travels on apiFetch instead).
  if (IS_PLUGIN) return { base: PLUGIN_BASE, key: "" };
  return {
    base: (localStorage.getItem("cockpit.base") || window.location.origin).replace(/\/+$/, ""),
    key: localStorage.getItem("cockpit.key") || "",
  };
}
export function setConfig(base: string, key: string) {
  localStorage.setItem("cockpit.base", base.replace(/\/+$/, ""));
  localStorage.setItem("cockpit.key", key);
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "content-type": "application/json" };
  // Plugin mode: drop the operator key — apiFetch attaches the console bearer.
  if (IS_PLUGIN) return h;
  const { key } = getConfig();
  if (key) h.Authorization = `users API-Key ${key}`;
  return h;
}

// ── REST helpers ─────────────────────────────────────────────────────────────
export async function list<T>(collection: string, query = ""): Promise<T[]> {
  const { base } = getConfig();
  const res = await req(`${base}/api/${collection}?${query}`, { headers: headers() });
  if (!res.ok) throw new Error(`${collection}: HTTP ${res.status}`);
  const json = (await res.json()) as { docs?: T[] };
  return json.docs ?? [];
}

export async function patch<T>(collection: string, id: string | number, data: Record<string, unknown>): Promise<T> {
  const { base } = getConfig();
  const res = await req(`${base}/api/${collection}/${id}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`patch ${collection}/${id}: HTTP ${res.status}`);
  const json = (await res.json()) as { doc?: T };
  return (json.doc ?? json) as T;
}

export async function createIdea(title: string, idea_status = "raw", extra: Record<string, unknown> = {}): Promise<Idea> {
  const { base } = getConfig();
  const res = await req(`${base}/api/ideas`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ title, idea_status, ...extra }),
  });
  if (!res.ok) throw new Error(`create idea: HTTP ${res.status}`);
  const json = (await res.json()) as { doc: Idea };
  return json.doc;
}

// ── inbox ↔ workspace model ──────────────────────────────────────────────────
// Raw/refined sparks live in the *inbox* (triage queue); a human promotes one
// to a *workspace* (→ accepted), where the outline is still gated. Killed are
// hidden everywhere.
export const INBOX_STATUSES = ["raw", "refined"] as const;
export const WORKSPACE_STATUSES = ["accepted", "promoted"] as const;

/** The triage inbox — raw + refined sparks not yet accepted into a workspace. */
export function loadInbox(): Promise<Idea[]> {
  return list<Idea>("ideas", "where[idea_status][in]=raw,refined&limit=300&sort=-createdAt&depth=0");
}

/** The workspace list — ideas a human has accepted (accepted + promoted). */
export function loadWorkspaces(): Promise<Idea[]> {
  return list<Idea>("ideas", "where[idea_status][in]=accepted,promoted&limit=200&sort=-updatedAt&depth=0");
}

/** Promote a spark into a workspace (raw/refined → accepted; outline still gated). */
export function promoteIdea(id: string | number): Promise<Idea> {
  return patch<Idea>("ideas", id, { idea_status: "accepted" });
}

/** Soft-delete — recoverable, vanishes from inbox + board (raw/refined → killed). */
export function killIdea(id: string | number): Promise<Idea> {
  return patch<Idea>("ideas", id, { idea_status: "killed" });
}

/**
 * Combine several sparks into one accepted workspace: mint a merged idea
 * (summary stitches each spark's title + summary; source records provenance),
 * then soft-kill the originals. Returns the new idea.
 */
export async function combineIdeas(ideas: Idea[]): Promise<Idea> {
  const title = (ideas[0]?.title || "Combined idea").trim();
  const summary = ideas
    .map((i) => `• ${i.title ?? "(untitled)"}${i.summary ? ` — ${i.summary}` : ""}`)
    .join("\n");
  const source = `combined: ${ideas.map((i) => i.id).join(", ")}`;
  const merged = await createIdea(title, "accepted", { summary, source });
  await Promise.all(ideas.map((i) => killIdea(i.id)));
  return merged;
}

/** Resolve an Idea's downstream chain through the pipeline relationships. */
export async function loadChain(idea: Idea): Promise<Chain> {
  const outline = (await list<Outline>("outlines", `where[idea][equals]=${idea.id}&limit=1&sort=-createdAt&depth=0`))[0];
  const draft = outline
    ? (await list<Draft>("drafts", `where[outline][equals]=${outline.id}&limit=1&sort=-createdAt&depth=0`))[0]
    : undefined;
  const cuts = draft ? await list<Cut>("cuts", `where[draft][equals]=${draft.id}&limit=50&depth=1`) : [];
  return { idea, outline, draft, cuts };
}

/** Escape text for safe insertion into HTML. */
function escapeHtml(s: string): string {
  return s.replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));
}

/** Blank-line-separated plaintext → simple paragraph HTML (the TipTap editor's seed). */
export function textToHtml(text: string): string {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (paras.length === 0) return "<p></p>";
  return paras.map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
}

/**
 * Blank-line-separated plaintext → minimal Lexical editor state. Mirrors the
 * Payload-side `plainToLexical` (apps/payload/src/lib/draft-gen.ts) so the body
 * the cockpit writes round-trips through the same draft pipeline.
 */
export function textToLexical(text: string): unknown {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const children = (paras.length > 0 ? paras : [text]).map((p) => ({
    type: "paragraph",
    format: "",
    indent: 0,
    version: 1,
    direction: "ltr",
    children: [{ type: "text", format: 0, style: "", mode: "normal", detail: 0, text: p, version: 1 }],
  }));
  return { root: { type: "root", format: "", indent: 0, version: 1, direction: "ltr", children } };
}

/**
 * Voice-grounded inline rewrite — the notes bubble menu's transport.
 * Hits Payload's `POST /api/ai/rewrite` (text + instruction + surface → on-voice
 * rewrite, rendered against the live voice DB; the endpoint also stashes the
 * ai-draft/human-edited pair for the corpus). Returns the rewritten text.
 */
export async function aiRewrite(text: string, instruction: string, surface?: string): Promise<string> {
  const { base } = getConfig();
  const res = await req(`${base}/api/ai/rewrite`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ text, instruction, surface }),
  });
  if (!res.ok) throw new Error(`rewrite: HTTP ${res.status}`);
  const json = (await res.json()) as { output?: string };
  return (json.output ?? "").trim();
}

/**
 * Inline autocomplete — the ghost-text transport. Hits Payload's
 * `POST /api/ai/complete` (latency-tuned, fast tier). Returns the continuation,
 * or "" on any miss (the extension treats empty as "no suggestion").
 */
export async function aiComplete(context: string, currentLine: string, surface?: string): Promise<string> {
  const { base } = getConfig();
  try {
    const res = await req(`${base}/api/ai/complete`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ context, current_line: currentLine, surface }),
    });
    if (!res.ok) return "";
    const json = (await res.json()) as { output?: string };
    return (json.output ?? "").trim();
  } catch {
    return "";
  }
}

/**
 * Slash-command generation — the `/` menu transport. Hits Payload's
 * `POST /api/ai/generate` (command verb + preceding context → generated text,
 * voice-grounded; also stashes the corpus pair). Returns the generated text.
 */
export async function aiGenerate(command: string, context: string, surface?: string): Promise<string> {
  const { base } = getConfig();
  const res = await req(`${base}/api/ai/generate`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ command, context, surface }),
  });
  if (!res.ok) throw new Error(`generate: HTTP ${res.status}`);
  const json = (await res.json()) as { output?: string };
  return (json.output ?? "").trim();
}

/** Flatten a Lexical richText value to plaintext (drafts store Lexical). */
export function lexicalToText(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(lexicalToText).join("");
  if (typeof node === "object") {
    const n = node as Record<string, unknown>;
    let out = "";
    if (typeof n.text === "string") out += n.text;
    if (n.root) out += lexicalToText(n.root);
    if (Array.isArray(n.children)) out += lexicalToText(n.children);
    if (n.type === "paragraph" || n.type === "heading") out += "\n\n";
    return out;
  }
  return "";
}

// ── stage / gate model (mirrors the pipeline's human gates) ──────────────────
export type Stage = "idea" | "outline" | "draft" | "cuts" | "publish";

export const STAGES: { id: Stage; label: string }[] = [
  { id: "idea", label: "Idea" },
  { id: "outline", label: "Outline" },
  { id: "draft", label: "Draft" },
  { id: "cuts", label: "Cuts" },
  { id: "publish", label: "Publish" },
];

const APPROVED = new Set(["approved", "scheduled", "published"]);

// ── board / overview model ───────────────────────────────────────────────────
export type BoardStage = "idea" | "outline" | "draft" | "cuts" | "scheduled" | "published";

export const BOARD_COLUMNS: { id: BoardStage; label: string }[] = [
  { id: "idea", label: "Idea" },
  { id: "outline", label: "Outline" },
  { id: "draft", label: "Draft" },
  { id: "cuts", label: "Cuts" },
  { id: "scheduled", label: "Scheduled" },
  { id: "published", label: "Published" },
];

export interface BoardCard {
  idea: Idea;
  stage: BoardStage;
  verdict?: string | null;
  cuts: number;
  updatedAt?: string;
}

interface Rel {
  id?: string | number;
}
function relId(ref: unknown): string | number | null {
  if (ref == null) return null;
  return typeof ref === "object" ? ((ref as Rel).id ?? null) : (ref as string | number);
}

/** Load every chain and place each at its current pipeline stage. ~5 queries total. */
export async function loadBoard(): Promise<Record<BoardStage, BoardCard[]>> {
  const [ideas, outlines, drafts, cuts, pubs] = await Promise.all([
    // Board = the active pipeline (accepted+); raw/refined sparks stay in the inbox.
    list<Idea & { updatedAt?: string }>("ideas", "limit=300&depth=0&where[idea_status][in]=accepted,promoted&sort=-updatedAt"),
    list<Outline & { idea?: unknown }>("outlines", "limit=400&depth=0"),
    list<Draft & { outline?: unknown }>("drafts", "limit=400&depth=0"),
    list<Cut & { draft?: unknown }>("cuts", "limit=600&depth=0"),
    list<{ cut?: unknown; pub_status?: string }>("publications", "limit=400&depth=0"),
  ]);

  const outlineByIdea = new Map<string | number, Outline>();
  for (const o of outlines) {
    const k = relId((o as { idea?: unknown }).idea);
    if (k != null && !outlineByIdea.has(k)) outlineByIdea.set(k, o);
  }
  const draftByOutline = new Map<string | number, Draft>();
  for (const d of drafts) {
    const k = relId((d as { outline?: unknown }).outline);
    if (k != null && !draftByOutline.has(k)) draftByOutline.set(k, d);
  }
  const cutsByDraft = new Map<string | number, Cut[]>();
  for (const c of cuts) {
    const k = relId((c as { draft?: unknown }).draft);
    if (k != null) (cutsByDraft.get(k) ?? cutsByDraft.set(k, []).get(k)!).push(c);
  }
  const pubsByCut = new Map<string | number, { pub_status?: string }[]>();
  for (const p of pubs) {
    const k = relId(p.cut);
    if (k != null) (pubsByCut.get(k) ?? pubsByCut.set(k, []).get(k)!).push(p);
  }

  const board: Record<BoardStage, BoardCard[]> = { idea: [], outline: [], draft: [], cuts: [], scheduled: [], published: [] };

  for (const idea of ideas) {
    const outline = outlineByIdea.get(idea.id);
    const draft = outline ? draftByOutline.get(outline.id) : undefined;
    const chainCuts = draft ? (cutsByDraft.get(draft.id) ?? []) : [];
    const chainPubs = chainCuts.flatMap((c) => pubsByCut.get(c.id) ?? []);

    let stage: BoardStage = "idea";
    if (chainPubs.some((p) => p.pub_status === "published")) stage = "published";
    else if (chainPubs.some((p) => p.pub_status === "scheduled")) stage = "scheduled";
    else if (draft?.draft_status === "locked") stage = "cuts";
    else if (outline?.outline_status === "locked") stage = "draft";
    else if (outline) stage = "outline";

    board[stage].push({
      idea,
      stage,
      verdict: draft?.review_verdict ?? null,
      cuts: chainCuts.length,
      updatedAt: idea.updatedAt,
    });
  }
  return board;
}

/** Which stage tabs are unlocked, given the chain — the pipeline's gates as UI. */
export function unlockedStages(chain: Chain | null): Record<Stage, boolean> {
  if (!chain) return { idea: true, outline: false, draft: false, cuts: false, publish: false };
  const promoted = chain.idea.idea_status === "promoted" || Boolean(chain.outline);
  const outlineLocked = chain.outline?.outline_status === "locked";
  const draftLocked = chain.draft?.draft_status === "locked";
  const anyApproved = chain.cuts.some((c) => APPROVED.has(c.cut_status ?? ""));
  return {
    idea: true,
    outline: promoted,
    draft: promoted && Boolean(outlineLocked),
    cuts: promoted && Boolean(outlineLocked) && Boolean(draftLocked),
    publish: anyApproved,
  };
}
