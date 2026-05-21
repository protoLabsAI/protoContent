/**
 * Users — the admin auth collection. Required by Payload for admin access.
 *
 * Studio operators only — Josh + partner + named contributors. Public auth
 * isn't a need; the marketing site doesn't have user accounts.
 */

import type { CollectionConfig } from "payload";

export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email"],
    description: "Studio operators who can edit Payload content.",
  },
  fields: [
    {
      name: "name",
      type: "text",
    },
  ],
};
