/**
 * Suites — mirrors schemas/lab/suite.schema.json.
 *
 * A benchmark suite the lab measures models against (claw-eval, function-calling,
 * code, safety). Carries the metric + direction so the board knows which way is
 * better. Seeded from specs/lab/suites/*.json by slug.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const Suites: CollectionConfig = {
  slug: "suites",
  labels: { singular: "Suite", plural: "Suites" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "metric", "direction", "task_type"],
    description: "A benchmark suite. Source: schemas/lab/suite.schema.json.",
  },
  access: { read: voiceRead, create: voiceWrite, update: voiceWrite, delete: voiceWrite },
  fields: [
    { name: "slug", type: "text", required: true, unique: true },
    { name: "name", type: "text", required: true, maxLength: 80 },
    { name: "metric", type: "text", required: true, admin: { description: "Default metric label — 'score', 'pass-rate'." } },
    {
      name: "direction",
      type: "select",
      defaultValue: "higher-better",
      options: [
        { label: "Higher is better", value: "higher-better" },
        { label: "Lower is better", value: "lower-better" },
      ],
    },
    {
      name: "task_type",
      type: "select",
      options: [
        { label: "Agentic", value: "agentic" },
        { label: "Function calling", value: "function-calling" },
        { label: "Code", value: "code" },
        { label: "Safety", value: "safety" },
        { label: "Knowledge", value: "knowledge" },
        { label: "Other", value: "other" },
      ],
    },
    { name: "description", type: "textarea", admin: { description: "What the suite measures — the ⓘ method text." } },
    { name: "harness_url", type: "text", admin: { description: "Link to the eval harness/repo." } },
  ],
};
