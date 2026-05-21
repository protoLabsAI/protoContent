/**
 * Voice principles — mirrors schemas/voice/principle.schema.json.
 *
 * Seeded from specs/voice/principles.json on first boot via a migration
 * (not yet implemented). Editors can add/edit through the admin UI; the
 * brand source-of-truth stays the JSON specs, but Payload becomes the
 * runtime layer that serves them.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const VoicePrinciples: CollectionConfig = {
  slug: "voice-principles",
  labels: { singular: "Voice principle", plural: "Voice principles" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["id_code", "kind", "title", "status"],
    description:
      "How every sentence sounds (voice principles V1–Vn) and the brand commitments (north-star P1–Pn). Source: schemas/voice/principle.schema.json.",
  },
  access: {
    // Brand voice is public-by-design — anyone can see what we'd ship.
    read: voiceRead,
    create: voiceWrite,
    update: voiceWrite,
    delete: voiceWrite,
  },
  fields: [
    {
      name: "id_code",
      label: "Identifier",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description: "V1, V2, … for voice; P1, P2, … for north-star.",
      },
    },
    {
      name: "slug",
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
      defaultValue: "voice",
      options: [
        { label: "Voice (sentence-level)", value: "voice" },
        { label: "North-star (brand commitment)", value: "north-star" },
      ],
    },
    {
      name: "body",
      type: "textarea",
      required: true,
    },
    {
      name: "applies_to",
      type: "array",
      label: "Applies to surfaces",
      admin: {
        description:
          "Optional. Surface IDs this principle especially applies to. Empty = all surfaces.",
      },
      fields: [{ name: "surface_id", type: "text" }],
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
