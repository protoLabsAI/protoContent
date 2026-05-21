/**
 * Voice custom endpoints — Payload routes mounted at /api/voice/*.
 *
 * /api/voice/context?surface=<id>  → text/plain composed system prompt.
 * /api/voice/surfaces              → JSON index of available surfaces.
 *
 * These mirror the legacy Python voice-server's hero routes. The standard
 * Payload collection endpoints (`/api/voice-principles`, `/api/lexicon-entries`,
 * etc.) cover the raw collection access — these add the composed views.
 */

import type { Endpoint } from "payload";

import { renderSystemPrompt, UnknownSurfaceError } from "../lib/voice/renderSystemPrompt";

const voiceContext: Endpoint = {
  path: "/voice/context",
  method: "get",
  handler: async (req) => {
    const url = new URL(req.url ?? "http://localhost/voice/context");
    const surface = url.searchParams.get("surface") ?? undefined;

    try {
      const prompt = await renderSystemPrompt(req.payload, surface);
      return new Response(prompt, {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    } catch (err) {
      if (err instanceof UnknownSurfaceError) {
        return Response.json(
          { error: err.message, known_surfaces: await knownSurfaces(req.payload) },
          { status: 404 },
        );
      }
      req.payload.logger.error({ msg: "voice/context failed", err });
      return Response.json(
        { error: err instanceof Error ? err.message : "internal error" },
        { status: 500 },
      );
    }
  },
};

const voiceSurfaces: Endpoint = {
  path: "/voice/surfaces",
  method: "get",
  handler: async (req) => {
    const result = await req.payload.find({
      collection: "surface-templates",
      limit: 200,
      sort: "surface_id",
    });
    const surfaces = result.docs.map((d: Record<string, unknown>) => ({
      id: d.surface_id,
      name: d.name,
      channel: d.channel,
      role: d.role,
      tone_register: d.tone_register ?? null,
    }));
    return Response.json({ surfaces, total: result.totalDocs });
  },
};

async function knownSurfaces(payload: Endpoint["handler"] extends (req: infer R) => unknown ? R extends { payload: infer P } ? P : never : never): Promise<string[]> {
  const result = await (payload as { find: (args: unknown) => Promise<{ docs: { surface_id: string }[] }> }).find({
    collection: "surface-templates",
    limit: 200,
    select: { surface_id: true },
  });
  return result.docs.map((d) => d.surface_id).sort();
}

export const voiceEndpoints: Endpoint[] = [voiceContext, voiceSurfaces];
