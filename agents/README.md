# agents/

Operational artifacts for content-generation AI agents. These are **not docs for humans** — they are system prompts and role prompts designed to be loaded directly into an LLM context.

## What's here

| File                | Role                                                                                         | Loaded by                                          |
| ------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `voice-system.md`   | **Base voice rules** for any agent that writes copy for protoLabs.studio. The "always load this" prompt. | Every content-generating agent.                    |
| `content-drafter.md` | **Role prompt** for the agent that converts shipped work into surface-appropriate drafts.     | The content-drafting step in the pipeline.         |

## How they relate to `docs/`

- `docs/brand/foundation.md` — *the source of truth for what the voice is.* Read by humans, referenced by agents.
- `docs/brand/voice-playbook.md` — *the source of truth for how to write in the voice across surfaces.* Read by humans, referenced by agents.
- `agents/*.md` — *operational compression of the above into instruction-tuned model context.* Imperative form, designed to fit in a system prompt without bloat.

**Rule:** when foundation or playbook changes, the agent files must be reviewed for drift. The docs are upstream; the agents are downstream artifacts. Always update the doc first, then propagate.

## Composition pattern

The intended load order in any content-generation flow:

```
[system] = agents/voice-system.md
         + agents/<role>.md      (e.g. content-drafter.md)
         + any task-specific instructions

[user] = the brief (what shipped, surface, specifics, constraints)
```

Voice-system is always first. Role prompts assume voice-system is already loaded and don't re-state its rules.

## What lives elsewhere

- **Pipeline orchestration** (when to call which agent, with what inputs) → `docs/content/pipeline.md` (coming in Step 3).
- **Python packages** that load these prompts and run agents → `packages/` (coming after Step 3).
- **Agent personas internal to protoMaker** (Quinn, AVA, Jon, Cindi) → *not here.* Those are engine-internal and out of scope for the brand. These files are the brand's voice, applied to whichever model/agent runs them.
