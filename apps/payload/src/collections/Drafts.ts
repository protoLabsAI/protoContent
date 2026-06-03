/**
 * Drafts — the long-form body, drafted against an outline.
 *
 * Voice-aligned via voice context. Each draft records the voice spec
 * revision in force when it was written, so we can correlate voice
 * changes with output drift later.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, hasRole, isOperator } from "../lib/access";
import { reviewDraft } from "../lib/content-review";

export const Drafts: CollectionConfig = {
  slug: "drafts",
  labels: { singular: "Draft", plural: "Drafts" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "draft_status", "outline", "updatedAt"],
    description: "Long-form body. Voice-aligned. Cuts derive from drafts.",
  },
  access: {
    read: canReadPipeline,
    create: hasRole(["operator", "cindi"]),
    update: hasRole(["operator", "cindi"]),
    delete: isOperator,
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "draft_status",
      type: "select",
      required: true,
      defaultValue: "draft",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Reviewed", value: "reviewed" },
        { label: "Locked — ready to cut", value: "locked" },
      ],
    },
    {
      name: "outline",
      type: "relationship",
      relationTo: "outlines",
      admin: { description: "Source outline." },
    },
    { name: "body", type: "richText", required: true },
    {
      name: "voice_spec_revision",
      type: "text",
      admin: { description: "Git short-hash of the voice specs in force when this draft was written." },
    },
    {
      name: "model_used",
      type: "text",
      admin: { description: "Model id if AI-drafted. Null for human-written." },
    },
    {
      name: "ai_origin",
      type: "select",
      defaultValue: "human-written",
      options: [
        { label: "Human-written", value: "human-written" },
        { label: "AI draft (raw)", value: "ai-draft" },
        { label: "AI draft → human edited", value: "ai-draft-human-edited" },
      ],
    },
    {
      name: "ai_previous_output",
      type: "textarea",
      admin: {
        condition: (_, siblingData) => siblingData?.ai_origin === "ai-draft-human-edited",
        description: "For ai-draft-human-edited drafts — the AI version before the human edit. Forms a preference pair for corpus capture.",
      },
    },
    // ── Fleet content review (protoContent#81 / jon#4) — written by the
    //    afterChange hook below. Advisory; never auto-locks. Read-only in admin.
    {
      name: "review_verdict",
      type: "text",
      admin: {
        readOnly: true,
        description:
          "Fleet content-review verdict (pass / changes_requested / error). Written by jon's content_review skill via the afterChange hook — advisory, like protopatch-review for code.",
      },
    },
    {
      name: "review_summary",
      type: "textarea",
      admin: { readOnly: true, description: "One-line gist from the last content review." },
    },
    {
      name: "review_findings",
      type: "json",
      admin: {
        readOnly: true,
        description: "Structured per-rule findings (content-review-v1) from the last review.",
      },
    },
    {
      name: "reviewed_at",
      type: "date",
      admin: { readOnly: true, description: "When the last content review ran." },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, operation, req, context }) => {
        // Skip the internal write the review itself makes (no recursion).
        if ((context as Record<string, unknown> | undefined)?.contentReview) return;
        // Only review drafts sitting in `draft` status.
        if (doc.draft_status !== "draft") return;
        // Fire on create, when the body changed, or when it just entered `draft`.
        const bodyChanged = JSON.stringify(doc.body) !== JSON.stringify(previousDoc?.body);
        const enteredDraft = previousDoc?.draft_status !== "draft";
        if (operation === "update" && !bodyChanged && !enteredDraft) return;

        // Fire-and-forget: don't block the save on an LLM review. The persistent
        // server keeps the promise alive; the verdict lands via a follow-up write.
        void reviewDraft(req.payload, doc as Parameters<typeof reviewDraft>[1]).catch((err) => {
          req.payload.logger.error({ msg: "[content-review] hook error", draftId: doc.id, err });
        });
      },
    ],
  },
  timestamps: true,
};
