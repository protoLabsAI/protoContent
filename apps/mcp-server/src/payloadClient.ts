/**
 * Thin HTTP client for the Payload API. The MCP server is a separate process
 * from Payload; it talks over HTTP. Default base URL is local dev; override
 * via PAYLOAD_API_URL when pointing at prod (protolabs.studio).
 */

const BASE = process.env.PAYLOAD_API_URL ?? "http://127.0.0.1:3000";

/**
 * API key for authenticating to Payload. When set, every request includes
 *   Authorization: users API-Key <key>
 * which Payload binds to the corresponding User record (see ADR 0004).
 * When unset, requests are anonymous — public-read endpoints still work;
 * authenticated endpoints return 403.
 *
 * Per-agent keys (PAYLOAD_API_KEY_JON, PAYLOAD_API_KEY_CINDI, etc.) are
 * deferred until per-tool `actingAs` routing lands (ADR 0004 §6).
 */
const API_KEY = process.env.PAYLOAD_API_KEY ?? "";

function authHeaders(): Record<string, string> {
  if (!API_KEY) return {};
  // Per Payload docs: `<collection-slug> API-Key <key>` — "users" is the
  // slug of the auth collection in this project.
  return { Authorization: `users API-Key ${API_KEY}` };
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: authHeaders() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GET ${path} → ${res.status} ${res.statusText}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

async function getText(path: string): Promise<string> {
  const res = await fetch(`${BASE}${path}`, { headers: authHeaders() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GET ${path} → ${res.status} ${res.statusText}: ${body.slice(0, 200)}`);
  }
  return await res.text();
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`POST ${path} → ${res.status} ${res.statusText}: ${errBody.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

// ---------- voice ----------

export async function voiceContext(surface?: string): Promise<string> {
  const query = surface ? `?surface=${encodeURIComponent(surface)}` : "";
  return await getText(`/api/voice/context${query}`);
}

export type SurfaceSummary = {
  id: string;
  name: string;
  channel: string;
  role: string;
  tone_register: string | null;
};

export async function voiceSurfaces(): Promise<SurfaceSummary[]> {
  const data = await get<{ surfaces: SurfaceSummary[]; total: number }>("/api/voice/surfaces");
  return data.surfaces;
}

export type Principle = {
  id_code: string;
  slug: string;
  title: string;
  body: string;
  kind: "voice" | "north-star";
  status?: string;
};

export async function voicePrinciples(kind?: "voice" | "north-star"): Promise<Principle[]> {
  const where = kind ? `&where[kind][equals]=${kind}` : "";
  const data = await get<{ docs: Principle[]; totalDocs: number }>(
    `/api/voice-principles?limit=200&sort=id_code${where}`,
  );
  return data.docs;
}

export type LexiconEntry = {
  rule: "use" | "avoid";
  term: string;
  replacement?: string | null;
  rationale?: string | null;
  category?: string | null;
};

export async function voiceLexicon(rule?: "use" | "avoid"): Promise<LexiconEntry[]> {
  const where = rule ? `&where[rule][equals]=${rule}` : "";
  const data = await get<{ docs: LexiconEntry[]; totalDocs: number }>(
    `/api/lexicon-entries?limit=500${where}`,
  );
  return data.docs;
}

export async function voiceValidateSurface(surfaceId: string): Promise<{
  valid: boolean;
  surface?: SurfaceSummary;
  known_surfaces?: string[];
}> {
  const all = await voiceSurfaces();
  const found = all.find((s) => s.id === surfaceId);
  if (found) return { valid: true, surface: found };
  return { valid: false, known_surfaces: all.map((s) => s.id).sort() };
}

// ---------- corpus ----------

export type CorpusCaptureArgs = {
  id_code: string;
  output: string;
  origin: "human-written" | "ai-draft" | "ai-draft-human-edited" | "published";
  surface?: string;
  prompt?: string;
  outline?: string;
  previous_output?: string;
  model?: string;
  style?: string;
  voice_spec_revision?: string;
  notes?: string;
  tags?: string[];
};

export async function corpusCapture(args: CorpusCaptureArgs): Promise<{
  id: string | number;
  id_code: string;
}> {
  const body = {
    ...args,
    style: args.style ?? "protoLabs.studio",
    tags: (args.tags ?? []).map((tag) => ({ tag })),
  };
  const result = await post<{ doc?: { id: string | number; id_code: string }; id?: string | number; id_code?: string }>(
    "/api/corpus-entries",
    body,
  );
  // Payload wraps create responses inconsistently across versions; normalize.
  const doc = result.doc ?? (result as { id: string | number; id_code: string });
  return { id: doc.id, id_code: doc.id_code };
}
