# Specs

Concrete instances of the schemas in [`schemas/`](../schemas/). Every file here validates against a schema in that directory — the schema is the contract, the spec is the data.

Three spec domains live side by side:

- **`voice/`** — the brand-voice configuration: the principles we follow, the lexicon we use and avoid, the mechanical style rules, and the per-surface drafting templates.
- **`lab/`** — the public data feed for the inference lab: model cards, benchmark suites, measured results, and experiment write-ups.
- **`media/`** — the catalog of approved campaign media (the files are release assets, not git): one catalog per campaign, written by the brandLaunch agent.

`schemas/` defines the contract for every domain, and the human-readable docs in `docs/reference/` mirror the specs. When a mirror diverges from a spec, the spec wins and the doc is updated to match.

## Layout

```
specs/
├── voice/                          # brand voice — see schemas/voice/
│   ├── principles.json             # validates against schemas/voice/principle.schema.json
│   ├── lexicon.json                # validates against schemas/voice/lexicon-entry.schema.json
│   ├── style.json                  # validates against schemas/voice/style-rule.schema.json
│   └── surfaces/
│       ├── twitter-single.json     # validates against schemas/voice/surface-template.schema.json
│       ├── twitter-thread.json
│       ├── youtube-intro.json
│       └── ...                     # one file per surface
│
├── media/                          # approved-media archive — see schemas/media/
│   └── catalog/
│       └── <slug>.json             #   validates against schemas/media/catalog.schema.json
│
└── lab/                            # inference-lab data feed — see schemas/lab/
    ├── model-cards/                # one served/evaluated model variant per file
    │   └── <slug>.json             #   validates against schemas/lab/model-card.schema.json
    ├── suites/                     # one benchmark suite per file
    │   └── <slug>.json             #   validates against schemas/lab/suite.schema.json
    ├── benchmark-results/          # one measured (model, suite) cell per file
    │   └── <id>.json               #   validates against schemas/lab/benchmark-result.schema.json
    └── experiments/                # one experiment write-up per file
        └── <slug>.json             #   validates against schemas/lab/experiment.schema.json
```

## voice/ — source of truth

The voice specs are the source of truth for the brand-voice system: they are hand-curated here, `schemas/voice/` defines their shape, and `docs/reference/` mirrors them. The Payload site (`apps/payload/`) seeds its voice collections from these files — see [Verifying a spec](#verifying-a-spec).

## lab/ — a mirrored data feed

The lab is a pure data feed. The authoritative numbers originate in the lab node repos (`protoLabsAI/lab`, `protoLabsAI/avaLab`); `specs/lab/**` is the committed mirror that this repo renders and seeds from. Each file validates against its schema in [`schemas/lab/`](../schemas/lab/):

| Directory | Schema (source of truth for shape) | What each file is |
| --- | --- | --- |
| `model-cards/` | `schemas/lab/model-card.schema.json` | One served/evaluated model variant (a quant is its own card). |
| `suites/` | `schemas/lab/suite.schema.json` | One benchmark suite, carrying its metric + direction. |
| `benchmark-results/` | `schemas/lab/benchmark-result.schema.json` | One measured `(model, suite)` cell, with its `run_url` + `command`. |
| `experiments/` | `schemas/lab/experiment.schema.json` | One experiment write-up (`question → method → result → what_didnt_work`). |

Results reference a `model-card` and a `suite` by slug; experiments reference `benchmark-results`. See [`schemas/lab/README.md`](../schemas/lab/README.md) for the full relationship map and the honesty/reproducibility contract. Don't transcribe numbers by hand — they are owned by the node repos.

## media/ — the approved-media archive

Another mirrored feed, like `lab/`. The brandLaunch agent's Campaign Studio plugin (`protoLabsAI/campaign-plugin`) backs every asset the operator approves up to this repo: the **file** as a release asset on the campaign's `media/<slug>` release (video never enters git history), and an **entry** in `specs/media/catalog/<slug>.json` — id, title, lane, kind, dimensions, duration, size, sha256, approval time and note, the release asset URL, the source campaign. The catalog arrives through **one open PR per campaign** (branch `media-catalog/<slug>`) that collects each new batch as a commit; merging it is a human's call. Append/update only — don't hand-edit entries. See [`schemas/media/README.md`](../schemas/media/README.md).

## Adding a new surface

1. Add the spec at `specs/voice/surfaces/<id>.json` matching `schemas/voice/surface-template.schema.json`.
2. Reflect it in `docs/reference/voice-playbook.md` §3.
3. Confirm it loads (see [Verifying a spec](#verifying-a-spec)).
4. The Payload app picks the spec up on the next `seed` — `specs/voice/surfaces/*.json` map to the `surface-templates` collection, so no manual registration is needed.

## Editing principles, lexicon, or style

1. Edit the JSON in place, keeping it valid against the matching schema in `schemas/voice/`.
2. Reflect the change in `docs/reference/foundation.md`.
3. Confirm it loads (see [Verifying a spec](#verifying-a-spec)).

## Verifying a spec

The schema in `schemas/` is the authoritative contract: a spec is valid when it conforms to its matching `*.schema.json` (JSON Schema draft-07). There is no standalone spec-validation CLI in the TypeScript workspace today — the retired Python `voice_core` validator has been removed.

What the current workspace supports (Node 22+, pnpm 10.12.1):

- **Repo gate** — `pnpm ci` runs exactly what CI runs: the workspace typecheck, the asset and plugin-kit drift checks, and the test suites.
- **Load the specs** — `pnpm --filter @protolabsai/payload seed` reads every file under `specs/voice/**` and `specs/lab/**` and upserts it into the Payload collections (idempotent, keyed by each spec's stable id). A spec that fails to parse or load surfaces here. Requires a configured database — see [`apps/payload/README.md`](../apps/payload/README.md).
