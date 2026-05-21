# corpus-core

Voice training-data corpus utilities. A tiny Python package — Pydantic model mirroring `schemas/corpus/entry.schema.json` plus a JSONL appender.

Any producer of on-brand content (today: `notes-server`; tomorrow: published-content scrapers, agent drafting tools, manual capture CLIs) writes entries via this lib.

## Use

```python
from corpus_core import CorpusEntry, append_entry

entry = CorpusEntry(
    id="...",
    output="The final, on-voice text.",
    previous_output="The AI draft this was edited from.",
    surface="twitter-single",
    origin="ai-draft-human-edited",
    voice_spec_revision="cde4324",
    model="claude-sonnet-4-6",
    tags=["release-note", "preference-pair"],
)
path = append_entry(entry)
# → <repo>/corpus/data/cde4324/entries.jsonl  (appended)
```

Entries are bucketed by `voice_spec_revision`, so all entries written against the same voice config cluster together. This makes it trivial to slice the corpus later by "what voice was in force when this was captured" — important once we start fine-tuning on a frozen voice slice.

## Why a separate package

The corpus model is consumed by every content-producing tool we'll build. Putting it in `voice-core` confuses concerns (corpus is data, voice is config); putting it in `notes-server` makes future producers depend on a server package. `corpus-core` is the right home.

## What's not built yet

- **JSON Schema validation** on append. Pydantic enforces the model; the JSON Schema is sibling-redundant for now. Add `jsonschema` validation if a non-Python producer starts writing.
- **Locking** for concurrent producers. Single-line POSIX appends are atomic up to ~PIPE_BUF size; for high-volume producers we'd add `filelock`.
- **Bulk readers** for training pipelines. Today consumers `glob` the JSONL files themselves.
