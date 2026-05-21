/**
 * Role-based access helpers — used across collection `access` blocks.
 *
 * See docs/decisions/0004-agent-auth-and-permissions.md for the matrix.
 *
 * Role conventions:
 *   operator  — full access. Humans on the team.
 *   jon       — GTM strategist. Ideas + outlines. No drafts, no publish.
 *   cindi     — content writer. Drafts + cuts + corpus capture. No publish.
 *   ava       — future ops/scheduling identity. Read-everything, write-state.
 *   observer  — read-only audit role. No writes anywhere.
 */

import type { Access, AccessArgs, FieldAccess } from "payload";

export type Role = "operator" | "jon" | "cindi" | "ava" | "observer";

type AccessReq = Pick<AccessArgs, "req">;

function userRole(args: AccessReq): Role | undefined {
  const user = args.req.user;
  if (!user) return undefined;
  // The role field is added on Users.ts; in payload-types it surfaces
  // as a literal union, but at runtime we just check the string value.
  return (user as unknown as { role?: Role }).role;
}

/**
 * Allow if the caller has any of the listed roles.
 * Returns a Payload Access function suitable for the `access` block.
 */
export const hasRole = (allowed: Role[]): Access =>
  (args) => {
    const role = userRole(args);
    if (!role) return false;
    return allowed.includes(role);
  };

/** Field-level variant — `hasRole`, but for `field.access`. */
export const fieldHasRole = (allowed: Role[]): FieldAccess =>
  ({ req }) => {
    const role = userRole({ req } as AccessReq);
    if (!role) return false;
    return allowed.includes(role);
  };

/** Most-permissive write set — operator only. */
export const isOperator: Access = hasRole(["operator"]);

/** Anyone authenticated, any role. Useful for "any agent can read this." */
export const isAnyAgent: Access = ({ req }) => Boolean(req.user);

/** Self-update — the user is updating their own record. */
export const isSelf: Access = ({ req, id }) => {
  if (!req.user) return false;
  if (!id) return false;
  return String(req.user.id) === String(id);
};

/** Convenience: agents allowed to read the content pipeline. */
export const canReadPipeline: Access = hasRole(["operator", "jon", "cindi", "ava", "observer"]);

/** Convenience: agents allowed to read the corpus. */
export const canReadCorpus: Access = hasRole(["operator", "observer"]);

/** Convenience: agents allowed to capture corpus entries. */
export const canWriteCorpus: Access = hasRole(["operator", "jon", "cindi"]);

/** Voice collections: read public, write operator-only. */
export const voiceRead: Access = () => true;
export const voiceWrite: Access = isOperator;
