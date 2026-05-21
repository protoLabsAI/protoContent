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
  ],
};
