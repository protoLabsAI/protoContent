/**
 * Outlines — the structure of a piece before any prose is written.
 *
 * Thesis + opening move + beats + closing turn + target surfaces + length.
 * Once an outline locks, drafting can start.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, hasRole, isOperator } from "../lib/access";
import { draftGenHook } from "../lib/draft-gen";

export const Outlines: CollectionConfig = {
  slug: "outlines",
  versions: { maxPerDoc: 100 },
  labels: { singular: "Outline", plural: "Outlines" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "outline_status", "primary_surface", "updatedAt"],
    description:
      "Structure before prose: thesis, opening, beats, closing turn. Promote a refined idea into an outline before drafting.",
  },
  access: {
    read: canReadPipeline,
    create: hasRole(["operator", "jon"]),
    update: hasRole(["operator", "jon"]),
    delete: isOperator,
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "outline_status",
      type: "select",
      required: true,
      defaultValue: "draft",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Locked — ready to draft", value: "locked" },
        { label: "Killed", value: "killed" },
      ],
    },
    {
      name: "idea",
      type: "relationship",
      relationTo: "ideas",
      admin: { description: "Source idea, if this outline came from one." },
    },
    {
      name: "thesis",
      type: "textarea",
      required: true,
      admin: { description: "One sentence. The bet the piece is making." },
    },
    {
      name: "opening_move",
      type: "textarea",
      required: true,
      admin: { description: "The specific moment, observation, or claim the piece opens with." },
    },
    {
      name: "beats",
      type: "array",
      labels: { singular: "Beat", plural: "Beats" },
      minRows: 1,
      admin: { description: "3-7 beats. Each beat is one section / one specific in the argument." },
      fields: [
        { name: "title", type: "text", required: true },
        { name: "notes", type: "textarea" },
      ],
    },
    {
      name: "closing_turn",
      type: "textarea",
      required: true,
      admin: { description: "The takeaway. The line that lands the bet." },
    },
    {
      name: "primary_surface",
      type: "relationship",
      relationTo: "surface-templates",
      required: true,
      admin: { description: "Primary surface the draft will target. Cuts derive from the draft." },
    },
    {
      name: "secondary_surfaces",
      type: "relationship",
      relationTo: "surface-templates",
      hasMany: true,
      admin: { description: "Additional surfaces this will get cut into." },
    },
    {
      name: "target_length",
      type: "text",
      admin: { description: "Free text — depends on the surface. '1500 words', '5 tweets', '30s spoken'." },
    },
  ],
  hooks: {
    // Draft generation on lock (the agentHook factory). Creates a Draft, which
    // then trips the content_review edge — the pipeline chains from here.
    afterChange: [draftGenHook],
  },
  timestamps: true,
};
