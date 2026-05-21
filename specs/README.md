# Specs

Concrete instances of the schemas in `schemas/`. These are the **actual voice data** — the principles we follow, the lexicon we use and avoid, the per-surface templates.

The specs are the source of truth for the system. The human-readable docs in `docs/reference/` are a mirror; when they diverge, the specs win and the docs get updated to match.

## Layout

```
specs/
└── voice/
    ├── principles.json          # validates against schemas/voice/principle.schema.json
    ├── lexicon.json             # validates against schemas/voice/lexicon-entry.schema.json
    └── surfaces/
        ├── twitter-single.json  # validates against schemas/voice/surface-template.schema.json
        ├── twitter-thread.json
        ├── youtube-intro.json
        └── ...                  # one file per surface
```

## Adding a new surface

1. Add the spec at `specs/voice/surfaces/<id>.json` matching `surface-template.schema.json`.
2. Reflect it in `docs/reference/voice-playbook.md` §3.
3. Run validation: `uv run python -m voice_core.validate specs/voice/surfaces/<id>.json`.
4. Pick the spec up in the server's surface registry (currently filesystem-scanned, so no manual registration needed).

## Editing principles or lexicon

1. Edit the JSON in place.
2. Reflect the change in `docs/reference/foundation.md`.
3. Run the benchmark suite — voice drift detectors will catch unintended impact (see `benchmarks/`).
