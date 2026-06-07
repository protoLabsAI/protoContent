/**
 * Corpus capture — the last edge, and the one that is NOT an agent edge.
 *
 * On publish, capture the piece as training signal: the final output plus its
 * full provenance (origin, the ai-draft→edit pair, surface, voice revision,
 * model). This closes the drift→fine-tune loop from the pattern doc — every
 * shipped piece feeds the eventual distribution model.
 *
 * It's a plain afterChange hook, not an agentHook: capturing published content
 * is a data operation, not a generation or a review. Calling an LLM to copy
 * provenance would be theater. (See docs/explanation/agent-native-pipeline.md.)
 */

import type { CollectionAfterChangeHook, Payload } from "payload";

import { richTextToPlain } from "./content-review";
import { surfaceSlugFromRef } from "./surfaces";

interface PubLike {
  id: string | number;
  title?: string;
  channel?: string;
  body?: unknown;
  cut?: string | number | { id?: string | number; content?: string; draft?: unknown; surface?: unknown } | null;
  pub_status?: string;
}

/** Resolve a relationship ref (id or populated doc) to the populated doc. */
async function load(payload: Payload, collection: string, ref: unknown): Promise<Record<string, unknown> | null> {
  if (ref == null) return null;
  if (typeof ref === "object") return ref as Record<string, unknown>;
  try {
    return (await payload.findByID({ collection: collection as never, id: ref as never, depth: 0 })) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

/** Capture a published Publication to the corpus, with provenance from its draft. Idempotent. */
export async function captureToCorpus(payload: Payload, pub: PubLike): Promise<void> {
  const id_code = `pub-${pub.id}`;
  const existing = await payload.find({
    collection: "corpus-entries" as never,
    where: { id_code: { equals: id_code } } as never,
    limit: 1,
  });
  if (existing.docs.length > 0) {
    payload.logger.info({ msg: "[corpus-capture] already captured — skip", pubId: pub.id });
    return;
  }

  const cut = await load(payload, "cuts", pub.cut);
  const draft = cut ? await load(payload, "drafts", cut.draft) : null;

  const output = richTextToPlain(pub.body).trim() || (typeof cut?.content === "string" ? cut.content : "");
  if (!output) {
    payload.logger.error({ msg: "[corpus-capture] no content to capture", pubId: pub.id });
    return;
  }

  const surface = (await surfaceSlugFromRef(payload, cut?.surface as never)) ?? "";

  await payload.create({
    collection: "corpus-entries" as never,
    data: {
      id_code,
      origin: (draft?.ai_origin as string) ?? "published",
      output,
      surface,
      previous_output: draft?.ai_previous_output,
      voice_spec_revision: draft?.voice_spec_revision,
      model: draft?.model_used,
      notes: `Auto-captured on publish of "${pub.title ?? id_code}" (${pub.channel ?? "?"}).`,
    } as never,
    overrideAccess: true,
  });

  payload.logger.info({
    msg: `[corpus-capture] captured ${id_code} (origin=${(draft?.ai_origin as string) ?? "published"})`,
    pubId: pub.id,
  });
}

/** The Publications afterChange hook — capture to corpus on publish. */
export const corpusCaptureHook: CollectionAfterChangeHook = ({ doc, previousDoc, operation, req }) => {
  const entered =
    doc.pub_status === "published" && (operation === "create" || previousDoc?.pub_status !== "published");
  if (!entered) return doc;

  // Fire-and-forget; capture lands shortly after the publish save.
  void captureToCorpus(req.payload, doc as PubLike).catch((err) =>
    req.payload.logger.error({ msg: "[corpus-capture] hook error", pubId: doc.id, err }),
  );
  return doc;
};
