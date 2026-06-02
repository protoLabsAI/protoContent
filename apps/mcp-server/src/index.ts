#!/usr/bin/env node
/**
 * studio-brand MCP server — stdio entrypoint.
 *
 * Exposes voice + corpus tools over stdio. Registered for Claude Code via
 * .mcp.json at the repo root. Talks to Payload via HTTP (default
 * http://127.0.0.1:3000, override via PAYLOAD_API_URL).
 *
 * For the HTTP transport (remote fleet agents like Jon), see ./http.ts
 * (pnpm start:http). Both entrypoints share the tool registrations in
 * ./server.ts.
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { buildServer } from "./server.js";

async function main(): Promise<void> {
  const server = buildServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Log to stderr so it doesn't interfere with the stdio JSON-RPC channel.
  process.stderr.write("studio-brand MCP server connected (stdio)\n");
}

main().catch((err) => {
  process.stderr.write(`studio-brand MCP server failed to start: ${err}\n`);
  process.exit(1);
});
