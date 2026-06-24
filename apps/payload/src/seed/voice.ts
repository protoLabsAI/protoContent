/**
 * Seed the voice collections from the JSON specs at the repo root.
 *
 * Idempotent — upserts by stable identifier (id_code or surface_id).
 * Reads:
 *   specs/voice/principles.json     → voice-principles
 *   specs/voice/lexicon.json        → lexicon-entries
 *   specs/voice/style.json          → style-rules
 *   specs/voice/surfaces/*.json     → surface-templates
 *
 * Source of truth remains the JSON specs; Payload mirrors them so the
 * admin UI + API can serve the data + edits to the live runtime can be
 * round-tripped back to the specs (round-trip is forthcoming).
 */

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// apps/payload/src/seed → ../../../.. = repo root
const REPO_ROOT = path.resolve(__dirname, "../../../..");
const SPECS = path.join(REPO_ROOT, "specs/voice");

type Principle = {
  id: string;
  slug: string;
  title: string;
  body: string;
  kind?: "voice" | "north-star";
  applies_to?: string[];
  status?: "draft" | "stable" | "locked";
};

type LexiconEntry = {
  rule: "use" | "avoid";
  term: string;
  replacement?: string;
  rationale?: string;
  category?: string;
  status?: "draft" | "stable" | "locked";
};

type StyleRule = {
  id: string;
  title: string;
  kind: "mechanics" | "pattern-ban";
  rule: string;
  example?: string;
  status?: "draft" | "stable" | "locked";
};

type SurfaceTemplate = {
  id: string;
  name: string;
  channel: string;
  role: string;
  tone_register?: string;
  length?: string;
  rules?: string[];
  skeleton?: string;
  examples?: {
    on_voice?: string[];
    off_voice?: { text: string; diagnosis: string }[];
  };
  status?: "draft" | "stable" | "locked";
  audience?: "free-practitioner" | "paid-learner";
};

async function readJson<T>(filename: string): Promise<T> {
  const content = await readFile(path.join(SPECS, filename), "utf-8");
  return JSON.parse(content) as T;
}

async function upsertByField<T extends Record<string, unknown>>(
  payload: Payload,
  collection: string,
  field: string,
  value: string,
  data: T,
): Promise<"created" | "updated"> {
  const existing = await payload.find({
    collection: collection as never,
    where: { [field]: { equals: value } } as never,
    limit: 1,
  });
  if (existing.docs.length > 0) {
    await payload.update({
      collection: collection as never,
      id: (existing.docs[0] as { id: string | number }).id as never,
      data: data as never,
    });
    return "updated";
  }
  await payload.create({ collection: collection as never, data: data as never });
  return "created";
}

export async function seedPrinciples(payload: Payload): Promise<void> {
  const principles = await readJson<Principle[]>("principles.json");
  let created = 0;
  let updated = 0;
  for (const p of principles) {
    const data = {
      id_code: p.id,
      slug: p.slug,
      title: p.title,
      body: p.body,
      kind: p.kind ?? "voice",
      applies_to: (p.applies_to ?? []).map((surface_id) => ({ surface_id })),
      status: p.status ?? "locked",
    };
    const result = await upsertByField(payload, "voice-principles", "id_code", p.id, data);
    result === "created" ? created++ : updated++;
  }
  payload.logger.info(`[seed] voice-principles: ${created} created, ${updated} updated (${principles.length} total)`);
}

export async function seedLexicon(payload: Payload): Promise<void> {
  const entries = await readJson<LexiconEntry[]>("lexicon.json");
  let created = 0;
  let updated = 0;
  for (const e of entries) {
    // Composite key: rule + term — same term can technically appear once per rule.
    const key = `${e.rule}::${e.term}`;
    const existing = await payload.find({
      collection: "lexicon-entries",
      where: {
        and: [{ rule: { equals: e.rule } }, { term: { equals: e.term } }],
      },
      limit: 1,
    });
    const data = {
      rule: e.rule,
      term: e.term,
      replacement: e.replacement,
      rationale: e.rationale,
      category: e.category,
      status: e.status ?? "locked",
    };
    if (existing.docs.length > 0) {
      await payload.update({
        collection: "lexicon-entries",
        id: existing.docs[0].id,
        data: data as never,
      });
      updated++;
    } else {
      await payload.create({ collection: "lexicon-entries", data: data as never });
      created++;
    }
  }
  payload.logger.info(`[seed] lexicon-entries: ${created} created, ${updated} updated (${entries.length} total)`);
}

export async function seedStyle(payload: Payload): Promise<void> {
  const rules = await readJson<StyleRule[]>("style.json");
  let created = 0;
  let updated = 0;
  for (const r of rules) {
    const data = {
      id_code: r.id,
      title: r.title,
      kind: r.kind,
      rule: r.rule,
      example: r.example,
      status: r.status ?? "locked",
    };
    const result = await upsertByField(payload, "style-rules", "id_code", r.id, data);
    result === "created" ? created++ : updated++;
  }
  payload.logger.info(`[seed] style-rules: ${created} created, ${updated} updated (${rules.length} total)`);
}

export async function seedSurfaces(payload: Payload): Promise<void> {
  const surfacesDir = path.join(SPECS, "surfaces");
  const files = (await readdir(surfacesDir)).filter((f) => f.endsWith(".json"));
  let created = 0;
  let updated = 0;
  for (const file of files) {
    const content = await readFile(path.join(surfacesDir, file), "utf-8");
    const s = JSON.parse(content) as SurfaceTemplate;
    const data = {
      surface_id: s.id,
      name: s.name,
      channel: s.channel,
      role: s.role,
      tone_register: s.tone_register,
      length: s.length,
      rules: (s.rules ?? []).map((rule) => ({ rule })),
      skeleton: s.skeleton,
      examples_on_voice: (s.examples?.on_voice ?? []).map((text) => ({ text })),
      examples_off_voice: (s.examples?.off_voice ?? []).map((ov) => ({
        text: ov.text,
        diagnosis: ov.diagnosis,
      })),
      status: s.status ?? "locked",
      audience: s.audience ?? "free-practitioner",
    };
    const result = await upsertByField(payload, "surface-templates", "surface_id", s.id, data);
    result === "created" ? created++ : updated++;
  }
  payload.logger.info(`[seed] surface-templates: ${created} created, ${updated} updated (${files.length} total)`);
}

export async function seedVoice(payload: Payload): Promise<void> {
  payload.logger.info("[seed] starting voice seed from " + SPECS);
  await seedPrinciples(payload);
  await seedLexicon(payload);
  await seedStyle(payload);
  await seedSurfaces(payload);
  payload.logger.info("[seed] voice seed complete");
}
