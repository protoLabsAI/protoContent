/**
 * Benchmark results — mirrors schemas/lab/benchmark-result.schema.json.
 *
 * One measured (model, suite) cell on the standing board. The honesty contract
 * is structural: every cell carries run_url + command. `model` and `suite` are
 * relationships resolved from spec slugs at seed time. The schema's `id` maps to
 * `result_id` here ('id' is reserved by Payload). Seeded by result_id.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const BenchmarkResults: CollectionConfig = {
  slug: "benchmark-results",
  labels: { singular: "Benchmark result", plural: "Benchmark results" },
  admin: {
    useAsTitle: "result_id",
    defaultColumns: ["result_id", "model", "suite", "metric", "value", "measured_at"],
    description: "One measured cell. Source: schemas/lab/benchmark-result.schema.json.",
  },
  access: { read: voiceRead, create: voiceWrite, update: voiceWrite, delete: voiceWrite },
  fields: [
    {
      name: "result_id",
      label: "Result ID",
      type: "text",
      required: true,
      unique: true,
      admin: { description: "Stable id — '<model-slug>--<suite-slug>'. Schema field: id." },
    },
    { name: "model", type: "relationship", relationTo: "model-cards", required: true },
    { name: "suite", type: "relationship", relationTo: "suites", required: true },
    { name: "metric", type: "text", required: true, admin: { description: "Metric label for this number — 'score', 'FC %'." } },
    { name: "value", type: "number", required: true },
    {
      name: "unit",
      type: "select",
      defaultValue: "ratio",
      options: [
        { label: "Ratio (0..1)", value: "ratio" },
        { label: "Percent (0..100)", value: "percent" },
        { label: "Count", value: "count" },
        { label: "Seconds", value: "seconds" },
        { label: "Tokens/sec", value: "tokens-per-second" },
        { label: "Other", value: "other" },
      ],
    },
    { name: "n_trials", type: "number", min: 1, admin: { description: "Trials averaged. 1 = single-trial." } },
    {
      name: "conditions",
      type: "group",
      admin: { description: "What makes this number reproducible + comparable." },
      fields: [
        { name: "thinking", type: "checkbox", admin: { description: "Extended thinking on?" } },
        { name: "judge", type: "text", admin: { description: "local, claude, human, exact-match." } },
        { name: "single_trial", type: "checkbox" },
        { name: "temperature", type: "number", min: 0 },
        { name: "notes", type: "text" },
      ],
    },
    { name: "run_url", type: "text", admin: { description: "Link to the run/logs that produced this number." } },
    { name: "command", type: "textarea", admin: { description: "Exact command to reproduce on the rig." } },
    { name: "measured_at", type: "date", admin: { description: "When the measurement was taken." } },
  ],
};
