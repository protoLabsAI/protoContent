/**
 * Cockpit lib — the thin Payload client + the stage/gate model.
 *
 * The cockpit is a local-first operator tool: it talks to the Payload REST API
 * with the operator's key (held in localStorage on the operator's machine). A
 * server proxy is the path to a shared/hosted deploy (see content-cockpit.md).
 */

// ── minimal doc shapes (just what the cockpit reads/writes) ──────────────────
export interface Idea {
  id: string | number;
  title?: string;
  idea_status?: string;
  summary?: string | null;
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
  const { key } = getConfig();
  const h: Record<string, string> = { "content-type": "application/json" };
  if (key) h.Authorization = `users API-Key ${key}`;
  return h;
}

// ── REST helpers ─────────────────────────────────────────────────────────────
export async function list<T>(collection: string, query = ""): Promise<T[]> {
  const { base } = getConfig();
  const res = await fetch(`${base}/api/${collection}?${query}`, { headers: headers() });
  if (!res.ok) throw new Error(`${collection}: HTTP ${res.status}`);
  const json = (await res.json()) as { docs?: T[] };
  return json.docs ?? [];
}

export async function patch<T>(collection: string, id: string | number, data: Record<string, unknown>): Promise<T> {
  const { base } = getConfig();
  const res = await fetch(`${base}/api/${collection}/${id}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`patch ${collection}/${id}: HTTP ${res.status}`);
  const json = (await res.json()) as { doc?: T };
  return (json.doc ?? json) as T;
}

export async function createIdea(title: string): Promise<Idea> {
  const { base } = getConfig();
  const res = await fetch(`${base}/api/ideas`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ title, idea_status: "raw" }),
  });
  if (!res.ok) throw new Error(`create idea: HTTP ${res.status}`);
  const json = (await res.json()) as { doc: Idea };
  return json.doc;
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
