/**
 * Lexicon entries — mirrors schemas/voice/lexicon-entry.schema.json.
 *
 * Use / avoid lexical rules. Seeded from specs/voice/lexicon.json.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const LexiconEntries: CollectionConfig = {
  slug: "lexicon-entries",
  labels: { singular: "Lexicon entry", plural: "Lexicon entries" },
  admin: {
    useAsTitle: "term",
    defaultColumns: ["rule", "term", "category", "status"],
    description:
      "Words and phrases we use or avoid. Source: schemas/voice/lexicon-entry.schema.json.",
  },
  access: {
    read: voiceRead,
    create: voiceWrite,
    update: voiceWrite,
    delete: voiceWrite,
  },
  fields: [
    {
      name: "rule",
      type: "select",
      required: true,
      options: [
        { label: "use", value: "use" },
        { label: "avoid", value: "avoid" },
      ],
    },
    {
      name: "term",
      type: "text",
      required: true,
    },
    {
      name: "replacement",
      type: "text",
      admin: { description: "For 'avoid' rules — what to use instead. Optional." },
    },
    {
      name: "rationale",
      type: "textarea",
      admin: { description: "Why this rule exists. Encouraged for avoid rules." },
    },
    {
      name: "category",
      type: "text",
      admin: {
        description:
          "Free-form grouping — 'marketing-jargon', 'hype', 'filler', 'explainer-preface', etc.",
      },
    },
    {
      name: "status",
      type: "select",
      defaultValue: "locked",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Stable", value: "stable" },
        { label: "Locked", value: "locked" },
      ],
    },
  ],
};
