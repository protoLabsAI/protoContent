/**
 * studio-brand MCP server factory.
 *
 * Builds an McpServer with the voice + corpus tools, transport-agnostic. The
 * stdio entrypoint (index.ts, used by .mcp.json / Claude Code) and the HTTP
 * entrypoint (http.ts, used by remote fleet agents like Jon) both call
 * buildServer() and attach their own transport.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import {
  corpusCapture,
  voiceContext,
  voiceLexicon,
  voicePrinciples,
  voiceSurfaces,
  voiceValidateSurface,
} from "./payloadClient.js";

export const SERVER_NAME = "studio-brand";
export const SERVER_VERSION = "0.2.0";

/** Construct a fresh studio-brand MCP server with all tools registered. */
export function buildServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  // ---------- voice tools ----------

  server.tool(
    "voice_context",
    "Composed system prompt for an LLM drafting protoLabs.studio content. Always call this BEFORE generating any on-brand content. With a surface, the prompt includes surface-specific rules and examples; without, returns universal voice only.",
    { surface: z.string().optional().describe("Surface ID (e.g. 'twitter-single', 'release-notes'). Optional. Call voice_surfaces() first to discover.") },
    async ({ surface }) => {
      const prompt = await voiceContext(surface);
      return { content: [{ type: "text", text: prompt }] };
    },
  );

  server.tool(
    "voice_surfaces",
    "List all registered voice surfaces. Each surface is a content type (Twitter post, blog opening, release notes, etc.) with its own rules and examples. Use this to discover what surface IDs are available before calling voice_context.",
    {},
    async () => {
      const surfaces = await voiceSurfaces();
      return { content: [{ type: "text", text: JSON.stringify(surfaces, null, 2) }] };
    },
  );

  server.tool(
    "voice_principles",
    "List voice or north-star principles. 'voice' for V1-V9 (sentence-level rules); 'north-star' for P1-P8 (brand commitments). Omit kind for both.",
    { kind: z.enum(["voice", "north-star"]).optional() },
    async ({ kind }) => {
      const principles = await voicePrinciples(kind);
      return { content: [{ type: "text", text: JSON.stringify(principles, null, 2) }] };
    },
  );

  server.tool(
    "voice_lexicon",
    "List the use/avoid lexicon. 'use' for preferred terms, 'avoid' for banned terms. Omit rule for both.",
    { rule: z.enum(["use", "avoid"]).optional() },
    async ({ rule }) => {
      const entries = await voiceLexicon(rule);
      return { content: [{ type: "text", text: JSON.stringify(entries, null, 2) }] };
    },
  );

  server.tool(
    "voice_validate_surface",
    "Confirm a surface ID is registered. Useful before drafting. Returns { valid, surface? | known_surfaces? }.",
    { surface: z.string() },
    async ({ surface }) => {
      const result = await voiceValidateSurface(surface);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
  );

  // ---------- corpus tool ----------

  server.tool(
    "corpus_capture",
    "Bank a piece of on-brand content as a corpus training-data entry. Use whenever you produce content that's on-voice — human-written, AI-drafted, or (most valuable) AI-drafted-then-human-edited as a preference pair. For ai-draft-human-edited, previous_output is required.",
    {
      output: z.string().min(1).describe("The final text. Required."),
      origin: z.enum(["human-written", "ai-draft", "ai-draft-human-edited", "published"]).describe("Where the output came from. Required."),
      prompt: z.string().optional().describe("What was asked. Strongly encouraged."),
      surface: z.string().optional().describe("Surface ID this content is for."),
      previous_output: z.string().optional().describe("For origin='ai-draft-human-edited' — the AI draft this was edited from. Forms a preference pair."),
      model: z.string().optional().describe("Model id used to produce ai-* drafts."),
      outline: z.string().optional().describe("Structured outline of the output."),
      style: z.string().optional().describe("Style label. Defaults to 'protoLabs.studio'."),
      voice_spec_revision: z.string().optional(),
      notes: z.string().optional(),
      tags: z.array(z.string()).optional(),
    },
    async (args) => {
      if (args.origin === "ai-draft-human-edited" && !args.previous_output) {
        throw new Error("origin='ai-draft-human-edited' requires previous_output (the AI draft this was edited from)");
      }
      const id_code = `corpus-${randomUUID()}`;
      const result = await corpusCapture({
        id_code,
        output: args.output,
        origin: args.origin,
        prompt: args.prompt,
        surface: args.surface,
        previous_output: args.previous_output,
        model: args.model,
        outline: args.outline,
        style: args.style,
        voice_spec_revision: args.voice_spec_revision,
        notes: args.notes,
        tags: args.tags,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ entry_id: result.id_code, payload_id: result.id }, null, 2),
          },
        ],
      };
    },
  );

  return server;
}
