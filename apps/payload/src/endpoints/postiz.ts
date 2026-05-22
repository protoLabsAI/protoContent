/**
 * Postiz operational endpoints — mounted at /api/postiz/*.
 *
 *   POST /api/postiz/reconcile  → run the reconciliation poll once
 *                                  (called by a sidecar cron every ~15 min)
 *   GET  /api/postiz/integrations → proxy GET to Postiz's /integrations
 *                                    so the admin can discover IDs without
 *                                    leaving the studio
 *
 * Both endpoints require operator role per ADR 0004. The reconcile cron
 * (in the homelab Docker Compose) authenticates with the operator user's
 * API key.
 */

import type { Endpoint } from "payload";

import { postizConfigured } from "../lib/postiz/client";
import { reconcilePublications } from "../lib/postiz/reconcile";

function isOperator(req: Parameters<NonNullable<Endpoint["handler"]>>[0]): boolean {
  const user = req.user as { role?: string } | undefined;
  return user?.role === "operator";
}

const reconcile: Endpoint = {
  path: "/postiz/reconcile",
  method: "post",
  handler: async (req) => {
    if (!isOperator(req)) {
      return Response.json({ error: "operator role required" }, { status: 403 });
    }
    try {
      const summary = await reconcilePublications(req.payload);
      return Response.json(summary);
    } catch (err) {
      req.payload.logger.error({ msg: "/api/postiz/reconcile failed", err });
      return Response.json(
        { error: err instanceof Error ? err.message : "internal error" },
        { status: 500 },
      );
    }
  },
};

const integrations: Endpoint = {
  path: "/postiz/integrations",
  method: "get",
  handler: async (req) => {
    if (!isOperator(req)) {
      return Response.json({ error: "operator role required" }, { status: 403 });
    }
    if (!postizConfigured()) {
      return Response.json(
        { error: "POSTIZ_API_URL and POSTIZ_API_KEY are not set in the env" },
        { status: 503 },
      );
    }
    try {
      const res = await fetch(`${process.env.POSTIZ_API_URL!.replace(/\/+$/, "")}/integrations`, {
        headers: { Authorization: process.env.POSTIZ_API_KEY! },
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        return Response.json(
          { error: `Postiz responded ${res.status}: ${text.slice(0, 300)}` },
          { status: res.status },
        );
      }
      const integrations = await res.json();
      return Response.json({ integrations });
    } catch (err) {
      req.payload.logger.error({ msg: "/api/postiz/integrations failed", err });
      return Response.json(
        { error: err instanceof Error ? err.message : "internal error" },
        { status: 500 },
      );
    }
  },
};

export const postizEndpoints: Endpoint[] = [reconcile, integrations];
