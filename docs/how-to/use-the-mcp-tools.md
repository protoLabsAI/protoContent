# How-to: Use the MCP tools from Claude Code

The studio-brand MCP server exposes voice + corpus as tools any MCP-compatible client (Claude Code, OpenCode, others) can call. This guide covers what's available and the common calling patterns.

## Setup

The MCP server is registered for this repo via [`/.mcp.json`](../../.mcp.json). When you open the studio-brand repo in Claude Code, the server starts automatically.

Required: Payload must be running locally. The MCP server talks to it over HTTP.

```bash
# In one terminal — boot Payload
cd apps/payload && pnpm dev

# In another (or just let Claude Code spawn it) — the MCP server reads/writes stdio
cd apps/mcp-server && pnpm start
```

Override the Payload URL via `PAYLOAD_API_URL` if Payload runs elsewhere (e.g. production at `https://protolabs.studio`).

## The 6 tools

| Tool | Inputs | Returns |
|---|---|---|
| `voice_context` | `{ surface?: string }` | Composed system prompt (text). |
| `voice_surfaces` | `{}` | `{ id, name, channel, role, tone_register }[]` |
| `voice_principles` | `{ kind?: "voice" \| "north-star" }` | Principle records. |
| `voice_lexicon` | `{ rule?: "use" \| "avoid" }` | Lexicon entries. |
| `voice_validate_surface` | `{ surface: string }` | `{ valid, surface?, known_surfaces? }` |
| `corpus_capture` | `{ output, origin, ... }` | `{ entry_id, payload_id }` |

Full descriptions live in [`apps/mcp-server/src/index.ts`](../../apps/mcp-server/src/index.ts).

## Common calling patterns

### Drafting on-brand content

The canonical pattern:

```
1. mcp__studio_brand__voice_surfaces()                       # discover surfaces
2. mcp__studio_brand__voice_context(surface='twitter-single') # get system prompt
3. (Claude Code's own LLM uses that as the system prompt
    when writing the user's requested draft)
4. mcp__studio_brand__corpus_capture(
     output='<final>',
     previous_output='<ai-draft>',
     origin='ai-draft-human-edited',
     surface='twitter-single',
     ...
   )                                                          # bank the pair
```

### Adding to the lexicon at runtime

For one-off "we should ban this word" moments while drafting:

```
mcp__studio_brand__voice_lexicon(rule='avoid')   # see what's already banned
# (Manually edit specs/voice/lexicon.json — the MCP server is read-only for
# the brand spec data. Then pnpm seed. The change shows up in subsequent
# voice_context calls.)
```

### Validating before generating

```
mcp__studio_brand__voice_validate_surface(surface='twitter-thread')
# → { valid: true, surface: { id, name, channel, role, tone_register } }

mcp__studio_brand__voice_validate_surface(surface='instagram-reel')
# → { valid: false, known_surfaces: [...] }
```

## What the MCP server is NOT

- **Not stateful.** Restarting drops nothing — all state lives in Payload.
- **Not the LLM.** The MCP server gives you voice rules; you still need to call your own LLM to actually draft content. (Notes-server's `/api/ai/rewrite` etc. covers the LLM call separately; the MCP server doesn't wrap that.)
- **Not authoritative for brand changes.** It serves the current state of Payload. To change the brand, edit `specs/voice/` and re-seed.

## Capture rules (P8 + DFT pre-work)

Per [foundation.md §10 P8 + decision ledger D7 in story.md](../explanation/story.md), the studio is banking corpus data for eventual distribution fine-tuning. **Capture rules:**

- **Always** capture `ai-draft-human-edited` pairs. They're preference pairs — the most valuable training signal.
- **Often** capture `human-written` content the studio publishes. Especially anything that lands in the world (release notes, breakdowns, threads with substance).
- **Sometimes** capture raw `ai-draft` for drift analysis — but only if it actually goes somewhere. Per-keystroke autocomplete drafts are noise, not signal.
- **Never** capture content that wasn't really used. The corpus is what shipped, not what was drafted in isolation.

`corpus_capture` enforces this softly — `origin: ai-draft-human-edited` requires `previous_output`. Other origins are advisory; the discipline is yours.

## When to call the MCP server vs. the HTTP API

| Use case | Use |
|---|---|
| Drafting from within Claude Code | MCP tools. They're already injected; no boilerplate. |
| Hitting the system from a script, CI job, or non-MCP agent | HTTP API at `/api/voice/*` and `/api/ai/*`. |
| Building a new agent or tool | HTTP API. Stable contract, language-agnostic. |
| Building a Claude Code plugin | MCP tools (this server is the model). |

## Where to extend

To add a tool, edit [`apps/mcp-server/src/index.ts`](../../apps/mcp-server/src/index.ts) and [`apps/mcp-server/src/payloadClient.ts`](../../apps/mcp-server/src/payloadClient.ts):

1. Add a fetcher in `payloadClient.ts` that hits the relevant Payload endpoint.
2. Register the tool in `index.ts` with `server.tool(name, description, schema, handler)`. Use Zod for the input schema.
3. Restart the MCP server (Claude Code re-launches it; for manual testing, `pnpm start` again).
4. Smoke-test via stdio JSON-RPC — see [`apps/mcp-server/README.md`](../../apps/mcp-server/README.md) for the test pattern.
