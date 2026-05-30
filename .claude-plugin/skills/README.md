# Plugin skills

Skills shipped with the `studio-brand` Claude Code plugin. Auto-discovered from this directory's subfolders.

| Skill | Role | Invoke |
|---|---|---|
| [`jon`](jon/SKILL.md) | **GTM strategist.** Writes briefs, not copy. Positioning checks, channel sequencing, competitive surveys, launch coordination. | `/jon <task>` |
| [`cindi`](cindi/SKILL.md) | **Content writer.** Drafts against a specific surface, captures ai-draft / human-edited pairs to the corpus, validates against the locked voice. | `/cindi <task>` |
| [`beads`](beads/SKILL.md) | **Running work tracker.** Operator + agent work that persists between sessions — voice gates, ops, watch items, decisions pending. | `/beads` |
| [`rabbit-hole`](rabbit-hole/SKILL.md) | **Research + retrieval (tool).** The `rh` CLI — web search, recall over the ingested corpus, multi-step deep research, ingest (parse/transcribe URLs/PDFs/audio/video). Grounds work + feeds the idea miner's media path. Not part of the jon→cindi flow; the agent shells out to `rh`. | (auto) |

## How they fit together

Standard flow for a piece of content:

```
operator
  └→ /jon [goal]                   →  brief (surface, thesis, beats, grounding)
       └→ /cindi [brief]            →  draft (voice-context-anchored)
            └→ operator edits       →  final
                 └→ corpus_capture  →  preference pair banked
```

Either skill can be called directly. Jon calls Cindi via the `Skill` tool when a strategy task naturally rolls into drafting.

## Why these specifically

Jon owns *what* to say and *where* to put it. Cindi owns *how* to say it once Jon has decided. The split matters because the voice (Cindi's job) is locked and shouldn't be relitigated every brief — and the strategy (Jon's job) can be wrong even when the voice is right. Two skills, two failure modes.

## Voice context is the substrate

Both skills' first action is to pull `mcp__studio_brand__voice_context(surface=<id>)` — the composed system prompt for the target surface. They don't infer the voice from training data; they read it from the running studio-brand MCP server.

## Adding more skills

Future studio-team skills (e.g., an Ava-equivalent for ops, a corpus-curator for periodic audit, etc.) drop in as new subdirectories here. Each gets its own `SKILL.md` with frontmatter and the same first-action discipline: pull voice context, ground the work, apply the locked brand.
