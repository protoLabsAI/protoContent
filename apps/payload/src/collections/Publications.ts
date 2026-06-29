/**
 * Publications — a scheduled or published unit. The calendar lives here.
 *
 * One cut → one publication (1:1). The publication record carries scheduling,
 * external IDs (Postiz, social URLs), and backdating metadata for retroactive
 * content (story.md decision D7).
 *
 * Filtering Publications by scheduled_date IS the editorial calendar.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, isOperator } from "../lib/access";
import { corpusCaptureHook } from "../lib/corpus-capture";

export const Publications: CollectionConfig = {
  slug: "publications",
  versions: { maxPerDoc: 100 },
  labels: { singular: "Publication", plural: "Publications" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "pub_status", "scheduled_date", "channel"],
    description:
      "The calendar + the published record. Filter by date for editorial view; filter by status for queue/published view.",
  },
  access: {
    read: canReadPipeline,
    // Publish is the operator's job — Cindi prepares Cuts, operator publishes.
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
      defaultValue: "scheduled",
      options: [
        { label: "Scheduled", value: "scheduled" },
        { label: "Published", value: "published" },
        { label: "Missed — needed reschedule", value: "missed" },
        { label: "Cancelled", value: "cancelled" },
      ],
    },
    {
      name: "cut",
      type: "relationship",
      relationTo: "cuts",
      required: true,
      admin: { description: "The cut being published." },
    },
    {
      name: "channel",
      type: "text",
      required: true,
      admin: {
        description:
          "Channel slug — 'twitter', 'youtube', 'github', 'discord', 'reddit', 'linkedin', 'huggingface', 'blog'. Should match the cut's surface.channel.",
      },
    },
    {
      name: "slug",
      type: "text",
      unique: true,
      admin: {
        description:
          "URL slug — required for channel='blog'. For other channels, used as a stable id in admin views. Auto-suggest from title if blank.",
      },
    },
    {
      name: "excerpt",
      type: "textarea",
      admin: { description: "Short preview shown in the blog index. One or two sentences." },
    },
    {
      name: "hero_image",
      type: "upload",
      relationTo: "media",
      admin: {
        description:
          "Optional hero image — rendered above the post and used as the social card (og:image) when set, else a generated card.",
      },
    },
    {
      name: "body",
      type: "richText",
      admin: {
        description:
          "Lexical body — the admin editor surface and the render fallback. For Markdown-authored posts the Markdown source (below) is what renders.",
      },
    },
    {
      name: "body_markdown",
      type: "textarea",
      admin: {
        description:
          "Markdown source. When set, this renders via the DS Markdown renderer (code highlighting, etc.) instead of the Lexical body. Authored Markdown lives here verbatim.",
      },
    },
    {
      name: "scheduled_date",
      type: "date",
      required: true,
      admin: {
        description: "When it's planned to publish. For backdated content, this is when it ENTERS the timeline.",
        date: { pickerAppearance: "dayAndTime" },
      },
    },
    {
      name: "published_date",
      type: "date",
      admin: {
        description: "When it actually went live. Set by the publish webhook (or manually).",
        date: { pickerAppearance: "dayAndTime" },
      },
    },
    {
      name: "is_backdated",
      type: "checkbox",
      defaultValue: false,
      admin: { description: "Marks retroactively-imported content. Story.md D7 option (b)." },
    },
    {
      name: "original_written_date",
      type: "date",
      admin: {
        condition: (_, siblingData) => siblingData?.is_backdated === true,
        description: "For backdated content — when it was actually written. Frontend shows a small 'originally written' footer when this differs from scheduled_date.",
        date: { pickerAppearance: "dayOnly" },
      },
    },
    {
      name: "external_id",
      type: "text",
      admin: { description: "Postiz scheduling ID (or other external scheduler's ID)." },
    },
    {
      name: "external_url",
      type: "text",
      admin: { description: "Public URL after publish — tweet URL, YouTube video URL, blog post URL." },
    },
    {
      name: "engagement",
      type: "json",
      admin: { description: "Engagement metrics blob — impressions, replies, forks, likes, etc. Updated periodically." },
    },
    {
      name: "notes",
      type: "textarea",
      admin: { description: "Internal notes — why this was scheduled now, what to watch for after publish, etc." },
    },
  ],
  hooks: {
    // Capture the piece to the corpus on publish (training signal). A plain
    // data hook — the one pipeline edge that needs no agent.
    afterChange: [corpusCaptureHook],
  },
  timestamps: true,
};
