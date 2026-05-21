/**
 * AI endpoints — voice-aware text operations.
 *
 * Port of legacy/packages/notes-server/src/notes_server/routes/ai.py
 * + the accept-ai-draft route from routes/notes.py.
 *
 *   POST /api/ai/rewrite       — text + instruction → on-voice rewrite
 *                                (returns draft_id for corpus capture)
 *   POST /api/ai/generate      — command + context → generated content
 *                                (returns draft_id for corpus capture)
 *   POST /api/ai/complete      — autocomplete; latency-tuned; no draft_id
 *   POST /api/ai/accept-draft  — pair a stashed AI draft with the human's
 *                                final content; writes a corpus-entries row
 */

import type { Endpoint } from "payload";

import { chatComplete, defaultModel, fastModel } from "../lib/llm/client";
import { newDraftId, popDraft, stashDraft } from "../lib/ai/pendingDrafts";
import { renderSystemPrompt, UnknownSurfaceError } from "../lib/voice/renderSystemPrompt";

const REWRITE_SUFFIX = `

You are now in REWRITE mode. The user will provide existing text plus an
instruction for how to rewrite it. Apply the instruction while keeping the
voice rules above as hard constraints — never violate them to satisfy the
instruction. Return ONLY the rewritten text; no preamble, no explanation,
no quotes around it.`;

const GENERATE_SUFFIX = `

You are now in GENERATE mode. The user will provide a command verb plus
context (and optionally a selection). Produce the requested output while
keeping the voice rules above as hard constraints. Return ONLY the generated
text; no preamble, no explanation, no quotes around it.`;

const COMPLETE_SYSTEM = `You are an inline text autocomplete engine for protoLabs.studio
content. Match the tone, vocabulary, and rhythm of the preceding text. Continue
the user's current line by 5-15 words. Hard rules:

- Output ONLY the continuation; no preamble, no formatting, no markdown.
- Never repeat text already written.
- Never start with hype openers ("Excited to", "Thrilled to", "We're SO").
- Never use: "AI-powered", "supercharge", "unlock", "revolutionary", "next-gen",
  "cutting-edge", "10x", "transforming", "just", "simply", "easily".
- If the context is ambiguous, output nothing.`;

async function getBody<T>(req: Request): Promise<T> {
  // Payload sometimes hands us a buffered body; use whichever's available.
  if (typeof req.json === "function") {
    return (await req.json()) as T;
  }
  throw new Error("request body unreadable");
}

function handleVoiceError(err: unknown, fallback: { status: number; msg: string }): Response {
  if (err instanceof UnknownSurfaceError) {
    return Response.json({ error: err.message }, { status: 404 });
  }
  return Response.json(
    { error: err instanceof Error ? err.message : fallback.msg },
    { status: fallback.status },
  );
}

const aiRewrite: Endpoint = {
  path: "/ai/rewrite",
  method: "post",
  handler: async (req) => {
    try {
      const body = await getBody<{
        text: string;
        instruction: string;
        surface?: string;
        model?: string;
      }>(req as unknown as Request);

      if (!body.text || !body.instruction) {
        return Response.json(
          { error: "text and instruction are required" },
          { status: 400 },
        );
      }

      const voicePrompt = await renderSystemPrompt(req.payload, body.surface);
      const system = voicePrompt.replace(/\n+$/, "") + REWRITE_SUFFIX;
      const user = `Instruction: ${body.instruction}\n\nText:\n${body.text}`;
      const model = body.model ?? defaultModel();

      const output = await chatComplete({ model, system, user });

      const draftId = newDraftId();
      stashDraft({
        draftId,
        surface: body.surface,
        model,
        instruction: body.instruction,
        originalText: body.text,
        aiOutput: output,
        createdAt: Date.now(),
      });

      return Response.json({ output, model, surface: body.surface, draft_id: draftId });
    } catch (err) {
      return handleVoiceError(err, { status: 500, msg: "rewrite failed" });
    }
  },
};

const aiGenerate: Endpoint = {
  path: "/ai/generate",
  method: "post",
  handler: async (req) => {
    try {
      const body = await getBody<{
        command: string;
        context: string;
        selection?: string;
        surface?: string;
        model?: string;
      }>(req as unknown as Request);

      if (!body.command || !body.context) {
        return Response.json(
          { error: "command and context are required" },
          { status: 400 },
        );
      }

      const voicePrompt = await renderSystemPrompt(req.payload, body.surface);
      const system = voicePrompt.replace(/\n+$/, "") + GENERATE_SUFFIX;
      const userParts = [`Command: ${body.command}`, "", `Context:\n${body.context}`];
      if (body.selection) {
        userParts.push("", `Selection:\n${body.selection}`);
      }
      const model = body.model ?? defaultModel();

      const output = await chatComplete({ model, system, user: userParts.join("\n") });

      const draftId = newDraftId();
      stashDraft({
        draftId,
        surface: body.surface,
        model,
        instruction: body.command,
        originalText: body.context,
        aiOutput: output,
        createdAt: Date.now(),
      });

      return Response.json({ output, model, surface: body.surface, draft_id: draftId });
    } catch (err) {
      return handleVoiceError(err, { status: 500, msg: "generate failed" });
    }
  },
};

const aiComplete: Endpoint = {
  path: "/ai/complete",
  method: "post",
  handler: async (req) => {
    try {
      const body = await getBody<{
        context?: string;
        current_line?: string;
        surface?: string;
        max_tokens?: number;
        model?: string;
      }>(req as unknown as Request);

      if (!body.context && !body.current_line) {
        return Response.json(
          { error: "provide context or current_line (or both)" },
          { status: 400 },
        );
      }

      // Validate surface eagerly for consistency, even though we don't use
      // the full voice context for complete (latency).
      if (body.surface) {
        const exists = await req.payload.find({
          collection: "surface-templates",
          where: { surface_id: { equals: body.surface } },
          limit: 1,
        });
        if (exists.docs.length === 0) {
          return Response.json(
            { error: `unknown surface: ${body.surface}` },
            { status: 404 },
          );
        }
      }

      const userParts: string[] = [];
      if (body.context) {
        userParts.push(`Preceding text:\n${body.context.slice(-2000)}`);
      }
      userParts.push(`Current line:\n${body.current_line ?? ""}`);
      userParts.push("Continue naturally:");
      const model = body.model ?? fastModel();

      const output = await chatComplete({
        model,
        system: COMPLETE_SYSTEM,
        user: userParts.join("\n\n"),
        maxTokens: body.max_tokens ?? 60,
        temperature: 0.3,
      });

      return Response.json({ output: output.trim(), model });
    } catch (err) {
      return handleVoiceError(err, { status: 500, msg: "complete failed" });
    }
  },
};

const aiAcceptDraft: Endpoint = {
  path: "/ai/accept-draft",
  method: "post",
  handler: async (req) => {
    try {
      const body = await getBody<{
        draft_id: string;
        final_content: string;
        tags?: string[];
      }>(req as unknown as Request);

      if (!body.draft_id || !body.final_content) {
        return Response.json(
          { error: "draft_id and final_content are required" },
          { status: 400 },
        );
      }

      const pending = popDraft(body.draft_id);
      if (!pending) {
        return Response.json(
          {
            error: `draft ${body.draft_id} not found (already accepted, expired with server restart, or never existed)`,
          },
          { status: 404 },
        );
      }

      const idCode = `corpus-${pending.draftId.replace(/^draft-/, "")}`;
      const tags = body.tags ?? [];
      if (pending.surface && !tags.includes(pending.surface)) {
        tags.push(pending.surface);
      }

      const entry = await req.payload.create({
        collection: "corpus-entries",
        data: {
          id_code: idCode,
          origin: "ai-draft-human-edited",
          surface: pending.surface,
          prompt: pending.instruction,
          output: body.final_content,
          previous_output: pending.aiOutput,
          model: pending.model,
          style: "protoLabs.studio",
          tags: tags.map((tag) => ({ tag })),
        },
      });

      return Response.json({
        corpus_entry_id: entry.id_code,
        corpus_entry_collection_id: entry.id,
      });
    } catch (err) {
      return Response.json(
        { error: err instanceof Error ? err.message : "accept-draft failed" },
        { status: 500 },
      );
    }
  },
};

export const aiEndpoints: Endpoint[] = [aiRewrite, aiGenerate, aiComplete, aiAcceptDraft];
