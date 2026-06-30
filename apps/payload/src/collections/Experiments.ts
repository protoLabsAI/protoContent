/**
 * Experiments — mirrors schemas/lab/experiment.schema.json.
 *
 * One lab experiment in its honest form: question → method → result → what
 * didn't work + reproduce command. `related_publication` ties the structured
 * experiment to its editorial write-up (→ publications); resolved from a slug
 * at seed time, left null with a warning if the publication isn't seeded yet.
 * Renders at /lab/experiments/[slug]. Seeded by slug.
 */

import type { CollectionConfig } from "payload";

import { voiceRead, voiceWrite } from "../lib/access";

export const Experiments: CollectionConfig = {
  slug: "experiments",
  labels: { singular: "Experiment", plural: "Experiments" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "status", "slug"],
    description: "One lab experiment. Source: schemas/lab/experiment.schema.json.",
  },
  access: { read: voiceRead, create: voiceWrite, update: voiceWrite, delete: voiceWrite },
  fields: [
    { name: "slug", type: "text", required: true, unique: true },
    { name: "title", type: "text", required: true, maxLength: 120 },
    {
      name: "status",
      type: "select",
      required: true,
      options: [
        { label: "Running", value: "running" },
        { label: "Done", value: "done" },
        { label: "Parked", value: "parked" },
        { label: "Inconclusive", value: "inconclusive" },
      ],
    },
    { name: "question", type: "textarea", required: true },
    { name: "method", type: "textarea", required: true },
    { name: "result_summary", type: "textarea", required: true },
    {
      name: "what_didnt_work",
      type: "textarea",
      admin: { description: "The signature honesty field — expected on any 'done' experiment." },
    },
    { name: "reproduce_cmd", type: "textarea", admin: { description: "Command(s) to reproduce on the rig." } },
    { name: "repo_url", type: "text", admin: { description: "Link to the experiment's code/data in protoLabsAI/lab." } },
    {
      name: "related_publication",
      type: "relationship",
      relationTo: "publications",
      admin: { description: "The blog publication that writes this experiment up." },
    },
    {
      name: "hero_metric",
      type: "group",
      admin: { description: "The one number that headlines the page." },
      fields: [
        { name: "label", type: "text" },
        { name: "value", type: "text", admin: { description: "Displayed value (string — carries units/symbols)." } },
        {
          name: "benchmark_result",
          type: "relationship",
          relationTo: "benchmark-results",
          admin: { description: "Ties the headline back to a traceable cell." },
        },
      ],
    },
  ],
};
