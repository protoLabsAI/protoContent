#!/usr/bin/env node
/**
 * studio-brand MCP server — Streamable HTTP entrypoint.
 *
 * Serves the same voice + corpus tools as the stdio entrypoint (index.ts) over
 * Streamable HTTP, so remote fleet agents (e.g. Jon, a protoAgent fork running
 * in its own container) can reach voice context without bundling Node. Stateful
 * session management per the MCP SDK: a session id is minted on `initialize`
 * and carried in the `mcp-session-id` header for follow-up POST/GET/DELETE.
 *
 *   PORT                 listen port (default 8787)
 *   MCP_HTTP_PATH        request path (default /mcp)
 *   STUDIO_BRAND_MCP_KEY optional — when set, callers must send a matching
 *                        `X-API-Key` (or `Authorization: Bearer <key>`) header
 *   PAYLOAD_API_URL / PAYLOAD_API_KEY — passed through to payloadClient (this
 *                        process authenticates to Payload, not the MCP caller)
 */

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { buildServer } from "./server.js";

const PORT = Number(process.env.PORT ?? 8787);
const MCP_PATH = process.env.MCP_HTTP_PATH ?? "/mcp";
const AUTH_KEY = (process.env.STUDIO_BRAND_MCP_KEY ?? "").trim();

// Active transports keyed by session id (set on initialize, cleared on close).
const transports: Record<string, StreamableHTTPServerTransport> = {};

function authorized(req: IncomingMessage): boolean {
  if (!AUTH_KEY) return true; // auth disabled — rely on network isolation
  const apiKey = (req.headers["x-api-key"] as string | undefined)?.trim();
  if (apiKey && apiKey === AUTH_KEY) return true;
  const auth = (req.headers["authorization"] as string | undefined)?.trim();
  if (auth?.startsWith("Bearer ") && auth.slice(7).trim() === AUTH_KEY) return true;
  return false;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(text);
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  if (chunks.length === 0) return undefined;
  return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
}

const httpServer = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    if (url.pathname === "/healthz") {
      sendJson(res, 200, { ok: true, server: "studio-brand" });
      return;
    }
    if (url.pathname !== MCP_PATH) {
      sendJson(res, 404, { error: "not found" });
      return;
    }
    if (!authorized(req)) {
      sendJson(res, 401, { jsonrpc: "2.0", error: { code: -32001, message: "unauthorized" }, id: null });
      return;
    }

    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    // POST — JSON-RPC requests (initialize + subsequent calls).
    if (req.method === "POST") {
      const body = await readBody(req);
      let transport = sessionId ? transports[sessionId] : undefined;

      if (!transport && isInitializeRequest(body)) {
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sid) => {
            transports[sid] = transport as StreamableHTTPServerTransport;
          },
        });
        transport.onclose = () => {
          if (transport?.sessionId) delete transports[transport.sessionId];
        };
        await buildServer().connect(transport);
      }

      if (!transport) {
        sendJson(res, 400, {
          jsonrpc: "2.0",
          error: { code: -32000, message: "No valid session — send an initialize request first." },
          id: null,
        });
        return;
      }

      await transport.handleRequest(req, res, body);
      return;
    }

    // GET (SSE stream) / DELETE (terminate) — require an existing session.
    if (req.method === "GET" || req.method === "DELETE") {
      const transport = sessionId ? transports[sessionId] : undefined;
      if (!transport) {
        sendJson(res, 400, { error: "missing or unknown mcp-session-id" });
        return;
      }
      await transport.handleRequest(req, res);
      return;
    }

    res.writeHead(405).end();
  } catch (err) {
    process.stderr.write(`studio-brand MCP HTTP error: ${err}\n`);
    if (!res.headersSent) sendJson(res, 500, { error: "internal error" });
  }
});

httpServer.listen(PORT, () => {
  process.stderr.write(
    `studio-brand MCP server listening on http://0.0.0.0:${PORT}${MCP_PATH} ` +
      `(auth ${AUTH_KEY ? "on" : "off"})\n`,
  );
});
