# Corpus schemas

Schemas for voice training data. The corpus is **the thing we bank now so we have it later**, when we move from system-prompt-only voice to fine-tuned voice.

## Why this exists

Per-prompt voice (today) and fine-tuned voice (eventually) use the same source material differently. A spec change here doesn't retrain a model; a corpus full of on-brand outputs does. If we don't capture our outputs now, we throw away every training sample we'd want when we run a fine-tune in N months.

Direction informed by [rosmine.ai — *Fixing LLM Writing with Distribution Fine-tuning*](https://rosmine.ai/2026/05/18/fixing-llm-writing-with-distribution-fine-tuning/) (DFT). Their argument: SFT trains per-sample and produces formulaic outputs (the "—", "it's not X, it's Y", "delve" tells); DFT trains the output *distribution* to match the human distribution and kills those tells.

## Schemas

| Schema | Concrete instances live at | Notes |
| --- | --- | --- |
| [`entry.schema.json`](entry.schema.json) | `corpus/<run>/*.jsonl` (one entry per line) | Required: `id`, `created_at`, `output`, `origin`. Everything else optional but strongly encouraged. |

## Required vs. optional

We chose **minimum required + most fields optional** because corpus entries will get captured from many different sources at different fidelity. A scraped Discord post may have only `output` + `origin='human-written'`; a tracked AI draft may have prompt, surface, outline, model, voice_spec_revision, and previous_output.

The cost of throwing away an under-specified entry is high (lost training signal). The cost of capturing a sparse entry is low (we can backfill later from logs).

## Origins

| Origin | Description | Value |
| --- | --- | --- |
| `human-written` | Hand-drafted by Josh or partner. The gold standard. | High — closest to the target distribution. |
| `ai-draft` | AI drafted using current voice context, not yet reviewed. | Medium — useful for distribution + drift detection. |
| `ai-draft-human-edited` | AI drafted, human revised. **Pair with `previous_output`.** | Highest — preference data + drift signal in one entry. |
| `published` | Final form, regardless of upstream origin. | High — what actually went into the world. |

## What this *isn't*

- Not a content management system. It's training data.
- Not a replacement for specs in `specs/voice/`. The specs are runtime config; corpus is offline training material.
- Not currently captured automatically. The capture plumbing is unbuilt — see `corpus/README.md` for the open questions.
