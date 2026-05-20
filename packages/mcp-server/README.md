# studio-brand-mcp

MCP server exposing studio-brand voice + corpus capture as tools. Stdio transport — works with Claude Code, OpenCode, and any MCP-compatible client.

## Install

This is a workspace member; it installs with the rest:

```bash
uv sync --all-packages
```

The MCP server is registered for this repo via [`/.mcp.json`](../../.mcp.json). When Claude Code (or any MCP host) opens the repo, the server starts on demand.

## Tools

All tools are **in-process** — they import `voice-core` and `corpus-core` directly. No separate server processes required.

### Voice (read)

| Tool | Returns |
|---|---|
| `voice_context(surface?)` | Composed system prompt for an LLM. The hero tool. |
| `voice_surfaces()` | List of registered surfaces (id, name, channel, role) |
| `voice_principles(kind?)` | Voice (V1-V8) or north-star (P1-P6) principles |
| `voice_lexicon(rule?)` | Use/avoid lexicon entries |
| `voice_validate_surface(id)` | Confirm a surface ID is registered |

### Corpus (write)

| Tool | Effect |
|---|---|
| `corpus_capture(output, origin, ...)` | Append a training-data entry to `corpus/data/<voice_spec_revision>/entries.jsonl`. Required: `output`, `origin`. Strongly encouraged: `surface`, `prompt`. For `origin='ai-draft-human-edited'`, `previous_output` is required (forms a preference pair). |

## What's NOT exposed (deliberately)

AI ops — `rewrite`, `generate`, `complete` — stay on `notes-server`'s HTTP API. Agents should pull `voice_context` from this MCP server and call the LLM directly. The notes-server flow is for higher-level drafting tied to a workspace + automatic capture pairing.

Reasons:
- Keeps the MCP server stateless and zero-dep on LLM credentials.
- An MCP-exposed rewrite tool would duplicate notes-server's logic.
- Agents calling their own LLM with voice_context is the cleaner pattern — they already have an LLM.

## How an agent uses this

```
1. agent calls mcp__studio_brand__voice_surfaces() to discover what's available
2. agent calls mcp__studio_brand__voice_context(surface='twitter-single')
3. agent calls its own LLM with that as the system prompt + user task
4. when the human accepts/edits, agent calls
   mcp__studio_brand__corpus_capture(
       output=<human-final>,
       previous_output=<agent-draft>,
       origin='ai-draft-human-edited',
       surface='twitter-single',
       model='claude-opus-4-7',
   )
```

That's it. Voice in, content out, signal banked.

## Manual run

For debugging:

```bash
uv run studio-brand-mcp                                # runs stdio MCP server
# Or via uv directly:
uv run python -m studio_brand_mcp.server
```

Tests:

```bash
uv run --with pytest pytest packages/mcp-server/tests
```
