/**
 * Pending-draft stash for corpus capture pairing.
 *
 * When `/api/ai/rewrite` or `/api/ai/generate` returns, the AI output is
 * stashed here keyed by draft_id. When the human accepts/edits and calls
 * `/api/ai/accept-draft`, we pair the AI output with the human-final
 * content into a corpus entry of origin=ai-draft-human-edited.
 *
 * In-memory and ephemeral — server restart drops drafts. Acceptable:
 * drafts are usually accepted shortly after generation; missing entries
 * are missing signal, not data corruption.
 */

import { randomUUID } from "node:crypto";

export type PendingDraft = {
  draftId: string;
  surface?: string;
  model: string;
  instruction?: string;
  originalText?: string;
  aiOutput: string;
  createdAt: number;
};

const stash = new Map<string, PendingDraft>();

export function newDraftId(): string {
  return `draft-${randomUUID()}`;
}

export function stashDraft(draft: PendingDraft): void {
  stash.set(draft.draftId, draft);
}

export function popDraft(draftId: string): PendingDraft | undefined {
  const draft = stash.get(draftId);
  if (draft) stash.delete(draftId);
  return draft;
}

export function peekDraft(draftId: string): PendingDraft | undefined {
  return stash.get(draftId);
}

export function pendingCount(): number {
  return stash.size;
}
