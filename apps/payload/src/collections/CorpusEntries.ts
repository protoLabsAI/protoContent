/**
 * Corpus entries — mirrors schemas/corpus/entry.schema.json.
 *
 * Training data for eventual distribution fine-tuning. Written by hooks on
 * publications (when origin is 'published') and by the accept-ai-draft flow
 * (origin 'ai-draft-human-edited'). See docs/reference/foundation.md and the
 * rosmine.ai DFT paper.
 */

import type { CollectionConfig } from "payload";

import { canReadCorpus, canWriteCorpus, isOperator } from "../lib/access";

export const CorpusEntries: CollectionConfig = {
  slug: "corpus-entries",
  versions: { maxPerDoc: 100 },
  labels: { singular: "Corpus entry", plural: "Corpus entries" },
  admin: {
    useAsTitle: "id_code",
    defaultColumns: ["id_code", "origin", "surface", "model", "created_at"],
    description:
      "Banked training data — human-written, ai-drafted, ai-drafted-then-edited, published. Source: schemas/corpus/entry.schema.json.",
  },
  access: {
    // Corpus content is sensitive — operator + observer only for read.
    read: canReadCorpus,
    // Agents that produce content can capture pairs they made.
    create: canWriteCorpus,
    // Corpus entries are append-only; operator handles repairs.
    update: isOperator,
    delete: isOperator,
  },
  fields: [
    {
      name: "id_code",
      type: "text",
      required: true,
      unique: true,
      admin: { description: "Stable identifier. UUID or content hash." },
    },
    {
      name: "origin",
      type: "select",
      required: true,
      options: [
        { label: "Human-written", value: "human-written" },
        { label: "AI draft (raw)", value: "ai-draft" },
        { label: "AI draft → human edited", value: "ai-draft-human-edited" },
        { label: "Published", value: "published" },
      ],
    },
    {
      name: "surface",
      type: "text",
      admin: { description: "Surface ID. Optional; null for ungrounded entries." },
    },
    {
      name: "prompt",
      type: "textarea",
      admin: { description: "What was asked. Strongly encouraged." },
    },
    {
      name: "output",
      type: "textarea",
      required: true,
    },
    {
      name: "previous_output",
      type: "textarea",
      admin: {
        description:
          "For origin='ai-draft-human-edited' — the AI draft this was edited from. Forms a preference pair.",
      },
    },
    {
      name: "outline",
      type: "textarea",
      admin: { description: "Structured outline of the output." },
    },
    {
      name: "style",
      type: "text",
      defaultValue: "protoLabs.studio",
    },
    {
      name: "target_length_tokens",
      type: "number",
      min: 1,
    },
    {
      name: "em_dash_allowed",
      type: "checkbox",
    },
    {
      name: "model",
      type: "text",
      admin: { description: "Model id used to produce the output. Null for human-written." },
    },
    {
      name: "voice_spec_revision",
      type: "text",
      admin: { description: "Git short-hash of the voice specs in force when produced." },
    },
    {
      name: "notes",
      type: "textarea",
    },
    {
      name: "tags",
      type: "array",
      fields: [{ name: "tag", type: "text" }],
    },
  ],
  timestamps: true,
};
