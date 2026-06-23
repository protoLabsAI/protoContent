/**
 * Surface templates — mirrors schemas/voice/surface-template.schema.json.
 *
 * Per-channel content templates (twitter-single, youtube-intro, release-notes,
 * etc.). Seeded from specs/voice/surfaces/*.json.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const SurfaceTemplates: CollectionConfig = {
  slug: "surface-templates",
  labels: { singular: "Surface template", plural: "Surface templates" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["surface_id", "channel", "name", "status"],
    description:
      "Per-channel drafting templates. Source: schemas/voice/surface-template.schema.json.",
  },
  access: {
    read: voiceRead,
    create: voiceWrite,
    update: voiceWrite,
    delete: voiceWrite,
  },
  fields: [
    {
      name: "surface_id",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description:
          "Kebab-case slug — 'twitter-single', 'youtube-intro', 'readme-hero', etc.",
      },
    },
    {
      name: "name",
      type: "text",
      required: true,
    },
    {
      name: "channel",
      type: "text",
      required: true,
    },
    {
      name: "role",
      type: "textarea",
      required: true,
    },
    {
      name: "tone_register",
      type: "text",
      admin: { description: "Tone register — 'Operator, dry', 'Peer, casual', etc." },
    },
    {
      name: "length",
      type: "text",
      admin: { description: "Target length — free text since the unit varies." },
    },
    {
      name: "rules",
      type: "array",
      fields: [{ name: "rule", type: "textarea", required: true }],
    },
    {
      name: "skeleton",
      type: "textarea",
    },
    {
      name: "examples_on_voice",
      type: "array",
      labels: { singular: "On-voice example", plural: "On-voice examples" },
      fields: [{ name: "text", type: "textarea", required: true }],
    },
    {
      name: "examples_off_voice",
      type: "array",
      labels: { singular: "Off-voice example", plural: "Off-voice examples" },
      fields: [
        { name: "text", type: "textarea", required: true },
        { name: "diagnosis", type: "textarea", required: true },
      ],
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
    {
      name: "audience",
      type: "select",
      defaultValue: "free-practitioner",
      admin: {
        description:
          "Register (v5 §3). free-practitioner = peer-voice, V9 applies, explainer prefaces banned. paid-learner = teaching-voice, V9 lifts. Gates the explainer-preface bans in renderSystemPrompt.",
      },
      options: [
        { label: "Free practitioner", value: "free-practitioner" },
        { label: "Paid learner", value: "paid-learner" },
      ],
    },
    // ─────────── Postiz cross-posting (optional) ───────────
    {
      name: "postiz_integration_id",
      type: "text",
      admin: {
        description:
          "Postiz integration ID for this surface. Leave empty for on-site-only surfaces (blog-opening, release-notes). Discover via GET /api/postiz/integrations once configured.",
      },
    },
    {
      name: "postiz_platform_type",
      type: "select",
      admin: {
        description:
          "Postiz platform __type for the settings payload. Maps to Postiz's per-platform settings discriminator.",
      },
      options: [
        { label: "—", value: "" },
        { label: "X / Twitter", value: "x" },
        { label: "LinkedIn", value: "linkedin" },
        { label: "Discord", value: "discord" },
        { label: "Reddit", value: "reddit" },
        { label: "YouTube", value: "youtube" },
        { label: "Threads", value: "threads" },
        { label: "Bluesky", value: "bluesky" },
        { label: "Instagram", value: "instagram" },
        { label: "Mastodon", value: "mastodon" },
      ],
    },
    {
      name: "postiz_settings_extra",
      type: "json",
      admin: {
        description:
          "Optional per-platform required settings (e.g., X: {who_can_reply_post: 'everyone'}; YouTube: {title, type}). Merged into the create-post settings payload.",
      },
    },
  ],
};
