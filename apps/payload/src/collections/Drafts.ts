/**
 * Drafts — the long-form body, drafted against an outline.
 *
 * Voice-aligned via voice context. Each draft records the voice spec
 * revision in force when it was written, so we can correlate voice
 * changes with output drift later.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, hasRole, isOperator } from "../lib/access";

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
  ],
  timestamps: true,
};
