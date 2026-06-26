/**
 * Tutorials — the /learn surface. The audience-facing TEACHING register
 * (foundation §3 Audience B), kept structurally separate from the peer-voice
 * blog so the two v5 registers can't blur. See ADR 0008.
 *
 * A flat guide with optional `series` grouping + `order` for sequencing.
 * `access` ships from day one (free | paid) so paid courses can ride the same
 * collection later (P8); enforcement is deferred — everything launches free.
 *
 * Distinct from docs/how-to/ in the repo, which is operator documentation.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, isOperator } from "../lib/access";

export const Tutorials: CollectionConfig = {
  slug: "tutorials",
  versions: { maxPerDoc: 100 },
  labels: { singular: "Tutorial", plural: "Tutorials" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "pub_status", "series", "order", "difficulty", "access"],
    description: "The /learn surface — teaching-voice guides. Free at launch; the access flag is built in for paid courses later.",
  },
  access: {
    read: canReadPipeline,
    create: isOperator,
    update: isOperator,
    delete: isOperator,
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "pub_status",
      type: "select",
      required: true,
      defaultValue: "draft",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Published", value: "published" },
      ],
    },
    {
      name: "slug",
      type: "text",
      unique: true,
      admin: { description: "URL slug — the guide lives at /learn/<slug>." },
    },
    {
      name: "excerpt",
      type: "textarea",
      admin: { description: "Short preview shown in the /learn index + as the social card description." },
    },
    {
      name: "access",
      type: "select",
      required: true,
      defaultValue: "free",
      options: [
        { label: "Free", value: "free" },
        { label: "Paid", value: "paid" },
      ],
      admin: { description: "Open-core posture (P8). Everything is free for now; enforcement is deferred." },
    },
    {
      name: "difficulty",
      type: "select",
      defaultValue: "intermediate",
      options: [
        { label: "Beginner", value: "beginner" },
        { label: "Intermediate", value: "intermediate" },
        { label: "Advanced", value: "advanced" },
      ],
    },
    {
      name: "est_time",
      type: "text",
      admin: { description: "Estimated time, e.g. '12 min'." },
    },
    {
      name: "series",
      type: "text",
      admin: { description: "Optional path/series this guide belongs to. The /learn index groups by series." },
    },
    {
      name: "order",
      type: "number",
      defaultValue: 0,
      admin: { description: "Sort order within a series (and the index). Lower first." },
    },
    {
      name: "prerequisites",
      type: "textarea",
      admin: { description: "What the reader should already know or have, one per line. Optional." },
    },
    {
      name: "hero_image",
      type: "upload",
      relationTo: "media",
      admin: { description: "Optional hero image — rendered above the guide and used as og:image when set, else a generated card." },
    },
    {
      name: "body",
      type: "richText",
      admin: { description: "Lexical body — the admin editor surface and the render fallback. The Markdown source (below) is what renders." },
    },
    {
      name: "body_markdown",
      type: "textarea",
      admin: {
        description:
          "Markdown source. When set, this renders via the DS Markdown renderer (code highlighting, etc.) instead of the Lexical body.",
      },
    },
    {
      name: "published_date",
      type: "date",
      admin: {
        description: "When it went live.",
        date: { pickerAppearance: "dayAndTime" },
      },
    },
  ],
  timestamps: true,
};
