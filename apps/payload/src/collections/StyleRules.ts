/**
 * Style rules — mirrors schemas/voice/style-rule.schema.json.
 *
 * Mechanical style rules (Oxford comma, em dash usage, product casing) and
 * pattern bans (no emoji as decoration). Seeded from specs/voice/style.json.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const StyleRules: CollectionConfig = {
  slug: "style-rules",
  labels: { singular: "Style rule", plural: "Style rules" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["id_code", "kind", "title", "status"],
    description:
      "Mechanical style rules and pattern-bans. Source: schemas/voice/style-rule.schema.json.",
  },
  access: {
    read: voiceRead,
    create: voiceWrite,
    update: voiceWrite,
    delete: voiceWrite,
  },
  fields: [
    {
      name: "id_code",
      type: "text",
      required: true,
      unique: true,
    },
    {
      name: "title",
      type: "text",
      required: true,
      maxLength: 80,
    },
    {
      name: "kind",
      type: "select",
      required: true,
      options: [
        { label: "Mechanics", value: "mechanics" },
        { label: "Pattern-ban", value: "pattern-ban" },
      ],
    },
    {
      name: "rule",
      type: "textarea",
      required: true,
    },
    {
      name: "example",
      type: "textarea",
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
