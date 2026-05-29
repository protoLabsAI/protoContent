/**
 * Ideas — sparks. The top of the content pipeline.
 *
 * Sources: Discord conversations, Reddit threads we engaged with, things that
 * broke in the dark factory, observations during builds, retroactive imports.
 *
 * An idea is raw. It might never become an outline. It might spawn multiple.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, hasRole, isOperator } from "../lib/access";

export const Ideas: CollectionConfig = {
  slug: "ideas",
  labels: { singular: "Idea", plural: "Ideas" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "idea_status", "source", "createdAt"],
    description:
      "Sparks at the top of the content pipeline. Promote to outline when there's enough to say.",
  },
  access: {
    read: canReadPipeline,
    // Jon owns ideation; operator can too.
    create: hasRole(["operator", "jon"]),
    update: hasRole(["operator", "jon"]),
    delete: isOperator,
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "idea_status",
      type: "select",
      required: true,
      defaultValue: "raw",
      options: [
        { label: "Raw — just captured", value: "raw" },
        { label: "Refined — sharpened, ready to promote", value: "refined" },
        { label: "Promoted — has an outline", value: "promoted" },
        { label: "Killed — not pursuing", value: "killed" },
      ],
    },
    {
      name: "source",
      type: "text",
      admin: { description: "Where the spark came from — 'Discord #general', 'r/MachineLearning', 'protoMaker PR #142', 'internal observation', etc." },
    },
    { name: "summary", type: "textarea", admin: { description: "1-3 sentences capturing the spark." } },
    { name: "raw_notes", type: "richText", admin: { description: "Free-form. Quotes, links, half-formed thoughts." } },
    {
      name: "candidate_surfaces",
      type: "relationship",
      relationTo: "surface-templates",
      hasMany: true,
      admin: { description: "Which content surfaces could this become?" },
    },
    {
      name: "tags",
      type: "array",
      fields: [{ name: "tag", type: "text" }],
    },
    {
      name: "intake_key",
      type: "text",
      index: true,
      admin: {
        readOnly: true,
        position: "sidebar",
        description:
          "Dedup key for fleet-surfaced ideas (source + first link). Set by POST /api/content-intake; empty for manually-created ideas. See protoContent#12.",
      },
    },
  ],
  timestamps: true,
};
