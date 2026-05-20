# corpus/

Banked voice training data. Append-only. Schema at [`schemas/corpus/entry.schema.json`](../schemas/corpus/entry.schema.json).

## Layout

```
corpus/
├── README.md
├── example.jsonl       # tracked — example entries showing the format
└── data/               # git-ignored — actual captured entries live here
    └── <run-id>/
        └── entries.jsonl
```

The schema and the example file are committed. **Actual corpus data is git-ignored** — corpus files will be large, often personal, and sometimes contain unpublished drafts. Real data lives under `corpus/data/`, which is in `.gitignore`.

## Format

Each entry is one line of JSON conforming to `entry.schema.json`. Files are `.jsonl` (newline-delimited JSON). Append-only — never rewrite existing lines.

## Capturing entries

**The capture pipeline doesn't exist yet.** Open questions:

- Does `voice-server` get a `POST /v1/corpus/entries` route, or is capture out-of-band (CLI / hook)?
- How do AI draft tools auto-submit on every generation? (probably: an HTTP middleware in the consumer)
- How do human edits get paired with the original draft? (probably: edit-aware UI captures both halves)
- Where does long-term storage live — git LFS, an S3 bucket, a Postgres table, just `~/protolabs/corpus/`?

The schema is the design contract. The capture surface is intentionally deferred until there's a real producer.

## Why we're banking now

Per the rosmine.ai DFT thesis: fine-tuning on voice eventually needs a few thousand to ~100K samples of on-brand output to match a target distribution. Every release note, Twitter post, blog opening, Discord announcement we write between now and then is training signal. If we don't capture it, we re-create it later from scratch or pay someone to.

Capturing is cheap. Re-capturing isn't possible.

## Validating an entry

```bash
# Validate a single-entry JSON file:
uv run voice-validate corpus/example.jsonl   # (CLI doesn't yet handle JSONL — coming with the capture pipeline)
```

For now, schema validation of corpus entries happens in code via `voice-core` Pydantic models (TBD — corpus models not yet added to voice-core).

## Quick smell-check

If you're inserting an entry by hand:

- Did you set `origin` correctly?
- If `origin` is `ai-draft-human-edited`, did you include `previous_output`?
- Did you set `voice_spec_revision` to the commit short-hash of the voice specs that produced the output? (`git rev-parse --short HEAD`)
- Is `output` the *final* text (not partials, not stream chunks)?
