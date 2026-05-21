# @protolabsai/mcp-server

studio-brand MCP server — exposes voice + corpus as tools over stdio. TypeScript replacement for `legacy/packages/mcp-server/` (FastMCP).

Talks to Payload over HTTP. Default base URL: `http://127.0.0.1:3000`. Override via `PAYLOAD_API_URL` for prod.

## Registered tools

Same 6 tools as the Python version, same response shapes.

| Tool | Purpose |
|---|---|
| `voice_context(surface?)` | Composed system prompt for an LLM. The hero tool. |
| `voice_surfaces()` | List of registered surfaces. |
| `voice_principles(kind?)` | Voice (V1–V9) or north-star (P1–P8) principles. |
| `voice_lexicon(rule?)` | Use/avoid lexicon. |
| `voice_validate_surface(surface)` | Confirm a surface exists. |
| `corpus_capture(output, origin, …)` | Bank a training-data entry. |

For full tool semantics see [`src/index.ts`](src/index.ts) — each `server.tool(...)` has the description Claude Code reads.

## Run

```bash
cd apps/mcp-server
pnpm start
# Server reads/writes JSON-RPC on stdio. Not useful from a terminal —
# normally launched by Claude Code via .mcp.json.
```

## Test via stdio JSON-RPC

```bash
(
  echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}'
  echo '{"jsonrpc":"2.0","method":"notifications/initialized"}'
  echo '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
  sleep 1
) | pnpm --silent start
```

Requires Payload to be running (`pnpm dev` in `apps/payload/`).

## .mcp.json registration

The repo's `.mcp.json` should point at this server (after `pnpm build` or via tsx directly):

```json
{
  "mcpServers": {
    "studio-brand": {
      "command": "pnpm",
      "args": ["--silent", "--filter", "@protolabsai/mcp-server", "start"],
      "cwd": "${CLAUDE_PLUGIN_ROOT}"
    }
  }
}
```

## Architecture

```
Claude Code
   │  stdio JSON-RPC
   ▼
@protolabsai/mcp-server      (this process)
   │  HTTP
   ▼
Payload (apps/payload)
   │  collections + endpoints
   ▼
SQLite / Postgres
```

The MCP server is a thin translation layer: incoming MCP tool calls → outgoing HTTP calls to Payload. Stateless.

## Why a separate process

Claude Code launches MCP servers via stdio. Payload is an HTTP server. Putting both in one process means running Payload during MCP startup, which is heavy and slow. A separate stdio process is cheap to start, and Payload runs continuously regardless.
