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
import { ideaRefineHook } from "../lib/idea-refine";
import { outlineGenHook } from "../lib/outline-gen";

export const Ideas: CollectionConfig = {
  slug: "ideas",
  versions: { maxPerDoc: 100 },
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
        { label: "Accepted — promoted to a workspace (outline still gated)", value: "accepted" },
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
    // ── Series grouping — lightweight, so the parts of a multi-part series hang
    //    together across the pipeline. Empty for standalone ideas. The series
    //    spine (receipts, outlines) lives in docs/explanation/<series>.md.
    {
      name: "series_slug",
      type: "text",
      index: true,
      admin: {
        position: "sidebar",
        description:
          "Series this idea belongs to (e.g. 'agentic-history'). Groups the parts of a multi-part series. Empty for standalone ideas.",
      },
    },
    {
      name: "series_part",
      type: "number",
      admin: {
        position: "sidebar",
        description: "1-based position within the series. Empty for standalone ideas.",
      },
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
    // ── Fleet idea refinement (idea_refine edge) — written by the afterChange
    //    hook below. Advisory; a `refine` recommendation advances raw→refined.
    {
      name: "refine_recommendation",
      type: "text",
      admin: {
        readOnly: true,
        description:
          "jon's idea_refine recommendation (refine / hold / kill / error). On `refine` the hook advances raw → refined; otherwise it stays raw with the recommendation attached. The promote gate stays human.",
      },
    },
    {
      name: "refine_summary",
      type: "textarea",
      admin: { readOnly: true, description: "Sharpened one-line summary from the last refinement." },
    },
    {
      name: "refine_findings",
      type: "json",
      admin: { readOnly: true, description: "Structured refinement (angle, §3 audience-fit, suggested surfaces, notes)." },
    },
    {
      name: "refined_at",
      type: "date",
      admin: { readOnly: true, description: "When the last refinement ran." },
    },
  ],
  hooks: {
    // Agent-edges (the agentHook factory). Mutually exclusive by status:
    // idea_refine fires on `raw`, outline_gen fires on the transition to `promoted`.
    afterChange: [ideaRefineHook, outlineGenHook],
  },
  timestamps: true,
};
