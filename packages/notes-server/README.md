# notes-server

Drafting surface for protoLabs.studio content. A tab-based workspace + voice-aware AI rewrite endpoint. Adapted from the protoMaker notes panel pattern; differences:

- **Markdown** content, not TipTap HTML.
- **Snake_case** field names everywhere.
- Tabs carry an optional **`surface`** field that auto-keys AI calls to the right voice context (no persona keyword matching).
- LLM calls go through the **OpenAI Python SDK** pointed at our LiteLLM gateway (`api.proto-labs.ai/v1`). Tailscale-protected; no auth on this server.

## Run

```bash
uv sync --all-packages

export OPENAI_API_KEY=…          # LiteLLM key
# Optional overrides:
# export OPENAI_BASE_URL=https://api.proto-labs.ai/v1
# export NOTES_REWRITE_MODEL=claude-sonnet-4-6
# export NOTES_WORKSPACE_PATH=/path/to/workspace.json

uv run notes-server               # default 127.0.0.1:8766
```

## Endpoints

```
GET    /healthz

GET    /v1/notes/workspace          # whole workspace
POST   /v1/notes/workspace          # replace whole workspace
POST   /v1/notes/tabs               # create tab → 201 + new tab
GET    /v1/notes/tabs/{id}          # get one tab (403 if agent_read=false)
PATCH  /v1/notes/tabs/{id}          # partial update (name, content, surface, permissions)
DELETE /v1/notes/tabs/{id}          # → 204

POST   /v1/ai/rewrite               # voice-aware rewrite
```

OpenAPI docs at `/docs`.

## `/v1/ai/rewrite` — the hero endpoint

```json
POST /v1/ai/rewrite
{
  "text": "We're excited to announce protoMaker 0.7!",
  "instruction": "Make it on-voice.",
  "surface": "twitter-single",
  "model": "claude-sonnet-4-6"        // optional
}

→ 200
{
  "output": "protoMaker 0.7 ships. Batches agent handoffs; …",
  "model": "claude-sonnet-4-6",
  "surface": "twitter-single"
}
```

What happens on the server:

1. Pull the voice context for `surface` from voice-core (in-process — not over HTTP).
2. Append a REWRITE-mode coda to it.
3. Send `{system: voice_context, user: instruction + text}` to the LLM via OpenAI SDK.
4. Return the model's response.

The system prompt is **the full voice context** for the surface — tagline, V1–V8, P1–P9, lexicon (use/avoid), per-surface rules + examples — followed by a hard "follow the rules above as constraints" coda. Surface unknown → 404.

## Storage

Workspace lives at `<repo>/corpus/drafts/workspace.json` by default. Override via `NOTES_WORKSPACE_PATH`. The directory is git-ignored (drafts shouldn't be committed).

## Why not OpenCode SDK?

OpenCode is TypeScript-only and runs as an HTTP server; the SDK is a TS client. For a stateless rewrite endpoint we don't need OpenCode's session/agent/tool features. Going through OpenAI SDK → LiteLLM gives us model routing without the extra hop. If we add session-aware or agent-loop endpoints later, that's when OpenCode (via its HTTP API) makes sense.

## What's not built yet

- `POST /v1/ai/complete` (Haiku autocomplete) and `POST /v1/ai/generate` (slash-command generation).
- Tab reorder route.
- Corpus capture — when a tab content changes after a rewrite, write a `corpus/data/<run>/entries.jsonl` entry pairing `previous_output` (the AI rewrite) with `output` (the human-edited final). Schema is in place (`schemas/corpus/entry.schema.json`); the pairing logic isn't.
- WebSocket events for live UI sync. Add when we have a UI.
- MCP shim. Layer on top of the HTTP API.
- Streaming responses (currently plain JSON).
- Permissions enforcement on `write` paths — only `read` (`get_tab`) checks `agent_read`. Mostly fine for now since there's no agent-vs-human distinction in callers yet.
