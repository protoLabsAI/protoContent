/**
 * Cuts — channel-specific versions of a draft.
 *
 * One draft fans into many cuts (Twitter thread, YouTube intro, Discord
 * post, blog opening, etc.). Each cut targets one surface. The draft is
 * the source-of-truth; cuts are derivations.
 */

import type { CollectionConfig } from "payload";

import { canReadPipeline, hasRole, isOperator } from "../lib/access";
import { maybePublishCutViaPostiz } from "../lib/postiz/publish";

export const Cuts: CollectionConfig = {
  slug: "cuts",
  labels: { singular: "Cut", plural: "Cuts" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "surface", "cut_status", "updatedAt"],
    description:
      "Channel-specific derivative of a draft. One draft → many cuts (one per surface).",
  },
  access: {
    read: canReadPipeline,
    create: hasRole(["operator", "cindi"]),
    update: hasRole(["operator", "cindi"]),
    delete: isOperator,
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "cut_status",
      type: "select",
      required: true,
      defaultValue: "drafted",
      options: [
        { label: "Drafted", value: "drafted" },
        { label: "Approved — ready to schedule", value: "approved" },
        { label: "Scheduled", value: "scheduled" },
        { label: "Published", value: "published" },
      ],
    },
    {
      name: "draft",
      type: "relationship",
      relationTo: "drafts",
      required: true,
      admin: { description: "Source draft. Cuts derive from drafts." },
    },
    {
      name: "surface",
      type: "relationship",
      relationTo: "surface-templates",
      required: true,
      admin: { description: "Which surface this cut targets — Twitter post, release notes, YouTube intro, etc." },
    },
    {
      name: "content",
      type: "textarea",
      required: true,
      admin: { description: "The actual cut text. Plain — Twitter posts, intros, etc. don't need rich text." },
    },
    {
      name: "media",
      type: "array",
      labels: { singular: "Media asset", plural: "Media assets" },
      admin: { description: "Image / video / link attachments for this cut." },
      fields: [
        { name: "kind", type: "select", options: ["image", "video", "link"], required: true },
        { name: "url", type: "text", required: true },
        { name: "alt", type: "text" },
      ],
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Fire only on transitions INTO 'approved' (not on every save of an
        // already-approved cut). On creation, previousDoc is undefined.
        const wasApproved = previousDoc?.cut_status === "approved";
        const isApproved = doc.cut_status === "approved";
        if (operation === "update" && (wasApproved || !isApproved)) return;
        if (operation === "create" && !isApproved) return;

        try {
          await maybePublishCutViaPostiz(req.payload, doc as Parameters<typeof maybePublishCutViaPostiz>[1]);
        } catch (err) {
          req.payload.logger.error({
            msg: "postiz publish hook failed (cut remains approved; no auto-retry)",
            cutId: doc.id,
            err,
          });
          // Do NOT rethrow — we don't want a Postiz outage to block saving
          // the cut transition itself. The reconcile cron handles the rest.
        }
      },
    ],
  },
  timestamps: true,
};
