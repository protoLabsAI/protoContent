/**
 * Media — uploaded images for hero cards and in-body graphics. Files land in
 * MinIO/S3 via the s3Storage plugin (wired in payload.config when S3_* is set;
 * local disk otherwise). Public read so the marketing site can serve them;
 * operators manage them.
 *
 * No image resizing yet (sharp isn't wired into buildConfig) — the original is
 * stored and served. Responsive sizes + a 1200×630 OG crop are a follow-up.
 */

import type { CollectionConfig } from "payload";

import { isOperator } from "../lib/access";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Media", plural: "Media" },
  access: {
    read: () => true,
    create: isOperator,
    update: isOperator,
    delete: isOperator,
  },
  admin: {
    useAsTitle: "alt",
    description: "Images for hero cards + in-body graphics. Always set alt text.",
  },
  upload: {
    mimeTypes: ["image/*"],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      admin: { description: "Accessible description — describe the image (required)." },
    },
    {
      name: "caption",
      type: "text",
      admin: { description: "Optional caption shown under the image." },
    },
  ],
};
