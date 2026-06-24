/**
 * Media — uploaded images for hero cards and in-body graphics. Files land in
 * MinIO/S3 via the s3Storage plugin (wired in payload.config when S3_* is set;
 * local disk otherwise). Public read so the marketing site can serve them;
 * operators manage them.
 *
 * sharp generates resized renditions on upload: `thumbnail`/`card`/`hero` for
 * responsive rendering and `og` (1200×630, focal-point crop) for social cards.
 * The original is always kept.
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
    focalPoint: true,
    adminThumbnail: "thumbnail",
    imageSizes: [
      // 16:9 thumbnail for the blog index + admin.
      { name: "thumbnail", width: 480, height: 270, position: "centre" },
      // Responsive renditions (proportional — no crop).
      { name: "card", width: 1024 },
      { name: "hero", width: 1600 },
      // Exact social-card dimensions — used as og:image for a pixel-perfect crop.
      { name: "og", width: 1200, height: 630, position: "centre" },
    ],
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
