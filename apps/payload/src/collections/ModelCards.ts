/**
 * Model cards — mirrors schemas/lab/model-card.schema.json.
 *
 * One row per model *variant* (a quant is its own card). Data owned by
 * protoLabsAI/lab; seeded from specs/lab/model-cards/*.json by slug.
 * Public-by-design — the whole point of /lab is a public data surface.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const ModelCards: CollectionConfig = {
  slug: "model-cards",
  labels: { singular: "Model card", plural: "Model cards" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "node", "tier", "vram_gb", "quant", "served_via"],
    description:
      "A model variant the lab serves/evaluates on one of the two nodes. Source: schemas/lab/model-card.schema.json.",
  },
  access: { read: voiceRead, create: voiceWrite, update: voiceWrite, delete: voiceWrite },
  fields: [
    { name: "slug", type: "text", required: true, unique: true },
    { name: "name", type: "text", required: true, maxLength: 80 },
    {
      name: "node",
      type: "select",
      required: true,
      options: [
        { label: "ava (A6000, llama.cpp/GGUF)", value: "ava" },
        { label: "protoLab (Blackwell, vLLM/FP8)", value: "protolab" },
      ],
      admin: { description: "Which physical node serves this variant. Cross-node numbers are not directly comparable." },
    },
    {
      name: "tier",
      type: "select",
      required: true,
      options: [
        { label: "Daily driver", value: "daily-driver" },
        { label: "Candidate", value: "candidate" },
        { label: "Parked", value: "parked" },
      ],
    },
    { name: "base", type: "text", required: true },
    { name: "quant", type: "text", admin: { description: "bf16, FP8, IQ2_XXS, …" } },
    { name: "vram_gb", type: "number", min: 0, admin: { description: "Measured VRAM footprint (GB) — the chart x-axis." } },
    { name: "tok_s", type: "number", min: 0, admin: { description: "Throughput, tokens/sec, on the rig." } },
    { name: "served_via", type: "text", admin: { description: "vLLM 0.22.1, llama.cpp, …" } },
    { name: "provenance_url", type: "text", admin: { description: "Where the weights live." } },
    {
      name: "flags",
      type: "array",
      admin: { description: "Short badge tags — 'our quant', 'best tool-caller', '[ava]'." },
      fields: [{ name: "flag", type: "text" }],
    },
    { name: "notes", type: "textarea", admin: { description: "One-line editorial note for the board's right column." } },
  ],
};
