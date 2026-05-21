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

GET    /v1/notes/workspace                          # whole workspace
POST   /v1/notes/workspace                          # replace whole workspace
POST   /v1/notes/tabs                               # create tab → 201 + new tab
GET    /v1/notes/tabs/{id}                          # get one tab (403 if agent_read=false)
PATCH  /v1/notes/tabs/{id}                          # partial update
DELETE /v1/notes/tabs/{id}                          # → 204
POST   /v1/notes/tabs/{id}/accept-ai-draft          # pair a draft → write corpus entry

POST   /v1/ai/rewrite                               # voice-aware rewrite  (returns draft_id)
POST   /v1/ai/generate                              # slash-command generation (returns draft_id)
POST   /v1/ai/complete                              # short autocomplete (no draft_id)
```

OpenAPI docs at `/docs`.

## The AI endpoints

### `/v1/ai/rewrite` — given text + instruction, return on-voice rewrite

```json
POST /v1/ai/rewrite
{
  "text": "We're excited to announce protoMaker 0.7!",
  "instruction": "Make it on-voice.",
  "surface": "twitter-single"
}
→ 200
{
  "output": "protoMaker 0.7 ships. Batches agent handoffs; …",
  "model": "claude-sonnet-4-6",
  "surface": "twitter-single",
  "draft_id": "draft-<uuid>"     // pass to accept-ai-draft to capture
}
```

System prompt = full voice context for the surface + REWRITE coda. Surface unknown → 404.

### `/v1/ai/generate` — slash-command style generation

```json
POST /v1/ai/generate
{
  "command": "Continue writing",
  "context": "protoMaker 0.7 ships today.",
  "surface": "twitter-single",
  "selection": "optional selected text"
}
→ 200 { output, model, surface, draft_id }
```

System prompt = full voice context + GENERATE coda. Use for "summarize", "expand", "continue writing", "fix grammar" — any command-shaped operation on a body of text.

### `/v1/ai/complete` — ghost-text autocomplete

```json
POST /v1/ai/complete
{
  "context": "preceding text…",
  "current_line": "what they're typing",
  "max_tokens": 60
}
→ 200 { output, model }
```

Latency-tuned. Lean system prompt (banned words inline; no full V1–V9 dump), fast model by default (Haiku tier via `NOTES_COMPLETE_MODEL`), `temperature=0.3`. **No `draft_id`** — per-keystroke pairing is too noisy to be useful training signal.

## Capture flow — banking ai-draft-human-edited pairs

```
1. POST /v1/ai/rewrite             → { output: "AI version", draft_id: "draft-…" }
2. (Human edits the output to taste in their UI / notes tab.)
3. POST /v1/notes/tabs/{id}/accept-ai-draft
       { draft_id: "draft-…", final_content: "Human version" }
   → tab content updated + corpus entry written:
       previous_output = "AI version"
       output          = "Human version"
       origin          = "ai-draft-human-edited"
```

Corpus entries land at `corpus/data/<voice_spec_revision>/entries.jsonl` (git-ignored). All entries written against the same voice spec cluster together — easy to slice the corpus by "what voice was in force when captured."

Drafts stash is **in-memory and ephemeral** — server restart drops pending drafts. Acceptable because drafts are typically accepted shortly after generation, and missing entries are missing signal (not data corruption).

## Storage

Workspace lives at `<repo>/corpus/drafts/workspace.json` by default. Override via `NOTES_WORKSPACE_PATH`. The directory is git-ignored (drafts shouldn't be committed).

## Why not OpenCode SDK?

OpenCode is TypeScript-only and runs as an HTTP server; the SDK is a TS client. For a stateless rewrite endpoint we don't need OpenCode's session/agent/tool features. Going through OpenAI SDK → LiteLLM gives us model routing without the extra hop. If we add session-aware or agent-loop endpoints later, that's when OpenCode (via its HTTP API) makes sense.

## What's not built yet

- Tab reorder route.
- WebSocket events for live UI sync. Add when we have a UI.
- MCP shim. Layer on top of the HTTP API.
- Streaming responses (currently plain JSON; OK for stateless backend use).
- Permissions enforcement on `write` paths — only `read` (`get_tab`) checks `agent_read`. Mostly fine for now since there's no agent-vs-human distinction in callers yet.
- Persistent pending-drafts stash. Today in-memory; restart drops drafts. Move to SQLite or Redis when a UI starts generating volume.
