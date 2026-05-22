/**
 * Users — auth collection. Required by Payload for admin access.
 *
 * Two flavors of user:
 *  - **Operators** (humans — Josh, partner, named contributors).
 *    Log in via /admin. Full or near-full access by role.
 *  - **Agents** (Jon, Cindi, future Ava-equivalent). Each is a User
 *    record with `useAPIKey: true` — they authenticate via
 *    `Authorization: users API-Key <key>` from the MCP server.
 *
 * Roles gate collection access via apps/payload/src/lib/access.ts.
 * See docs/decisions/0004-agent-auth-and-permissions.md.
 */

import type { CollectionConfig } from "payload";

import { isOperator, isSelf } from "../lib/access";

// Cookie `secure` flag — defaults true in production. Set
// PAYLOAD_COOKIES_SECURE=false for staging behind plain HTTP, otherwise the
// browser silently drops the auth cookie and login bounces to the form.
const cookiesSecure = process.env.PAYLOAD_COOKIES_SECURE === "false"
  ? false
  : process.env.NODE_ENV === "production";

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    // Adds an apiKey field + admin UI to generate/rotate per-user keys.
    // Keys are encrypted at rest; rotating PAYLOAD_SECRET invalidates them.
    useAPIKey: true,
    cookies: {
      secure: cookiesSecure,
      sameSite: "Lax",
    },
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "role", "name"],
    description:
      "Operators + agent identities. Agents authenticate via API key sent from the MCP server.",
  },
  access: {
    // Only the operator can list / inspect users.
    read: isOperator,
    create: isOperator,
    // Operators or the user themselves (lets an agent update its own metadata
    // if/when that becomes useful; today nobody does).
    update: ({ req }) => isOperator({ req }) || isSelf({ req }),
    delete: isOperator,
    // Admin UI access — operators only. The `admin` access function must
    // return boolean (not the AccessResult union the data-access fns use),
    // so we coerce isOperator's result.
    admin: ({ req }) => isOperator({ req }) === true,
  },
  fields: [
    {
      name: "name",
      type: "text",
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "operator",
      admin: {
        description:
          "Determines what this user can read/write. operator=full access; jon=GTM scope (ideas, outlines); cindi=writer scope (drafts, cuts, corpus); ava=future ops; observer=read-only audit role.",
      },
      options: [
        { label: "Operator (full access)", value: "operator" },
        { label: "Jon — GTM strategist", value: "jon" },
        { label: "Cindi — content writer", value: "cindi" },
        { label: "Ava — ops (reserved)", value: "ava" },
        { label: "Observer (read-only)", value: "observer" },
      ],
    },
    {
      name: "description",
      type: "textarea",
      admin: {
        description: "What this user / agent is for. Free-form.",
      },
    },
  ],
};
