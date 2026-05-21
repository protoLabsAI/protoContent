/**
 * Health endpoints — for Caddy + Docker healthchecks.
 *
 *   GET /api/health        → 200 { ok: true } iff the DB ping succeeds.
 *   GET /api/health/live   → 200 always (process liveness)
 *
 * Cheap. Avoids hitting any business logic. Returns 503 if DB is sick.
 */

import type { Endpoint } from "payload";

const live: Endpoint = {
  path: "/health/live",
  method: "get",
  handler: async () => {
    return Response.json({ ok: true });
  },
};

const ready: Endpoint = {
  path: "/health",
  method: "get",
  handler: async (req) => {
    try {
      // Minimal DB ping — count is cheap on any backend.
      await req.payload.count({
        collection: "voice-principles",
        where: {},
      });
      return Response.json({ ok: true });
    } catch (err) {
      req.payload.logger.error({ msg: "health probe failed", err });
      return Response.json(
        {
          ok: false,
          error: err instanceof Error ? err.message : "unknown",
        },
        { status: 503 },
      );
    }
  },
};

export const healthEndpoints: Endpoint[] = [live, ready];
