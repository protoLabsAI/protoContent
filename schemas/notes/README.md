# Notes schemas

The notes workspace is the **drafting surface** for protoLabs.studio content. Adapted from the protoMaker notes panel pattern; differences:

- **Markdown content**, not TipTap HTML. We're backend-first; UI can render markdown to HTML later.
- **Snake_case fields**, consistent with the rest of studio-brand specs.
- **`surface` field on each tab** ties the tab to a voice surface (`specs/voice/surfaces/<id>.json`). AI endpoints in `notes-server` use this to pull the right voice context automatically.

## Schemas

| Schema | Notes |
| --- | --- |
| [`tab.schema.json`](tab.schema.json) | One tab. Holds id, name, markdown content, optional `surface`, permissions, metadata. |
| [`workspace.schema.json`](workspace.schema.json) | The whole workspace — `version`, `workspace_version` (monotonic), `active_tab_id`, `tab_order`, `tabs` map. |

## Layout in a running notes-server

```
corpus/drafts/
└── workspace.json         # the live workspace (git-ignored)
```

A single JSON file. No per-tab files; the workspace is loaded/saved whole. This mirrors protoMaker's approach and stays simple for the volumes we expect (tens of tabs, not thousands).

## The `surface` binding

The most studio-brand-specific addition. When a tab carries `"surface": "twitter-single"`:

1. AI endpoints in `notes-server` look up the surface in `voice-core`.
2. The rendered system prompt for that surface is prepended to any LLM call originating from that tab.
3. The corpus-capture pipeline (eventually) tags entries originating from this tab with `surface: twitter-single`.

When `surface` is null/missing, AI calls use the universal voice context (no surface section).

## Relationship to corpus

A tab is **work in progress**. A `corpus/data/<run>/entries.jsonl` entry is the **captured artifact** — final state of a draft, paired with the AI-draft that preceded it for `ai-draft-human-edited` entries. The notes system is the natural producer for corpus entries; the linkage is via `previous_output` (the AI draft) and the user's edited content (the next saved tab content).

Pipeline isn't wired yet — see `corpus/README.md` §"Capturing entries" for the open questions.
