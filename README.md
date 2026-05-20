# studio-brand

Content & branding strategy hub for **protoLabs.studio**.

> Local checkout path may be `studio-content/` (historical); the project name and GitHub repo are `studio-brand`.

Three things live here, layered:

1. **Schemas & specs** — JSON Schema definitions of the data model (voice principles, lexicon, surface templates, …) and the concrete instances of them. The source of truth.
2. **Packages** — Python libraries that load, validate, render, and serve the specs. `voice-core` is the lib; `voice-server` is the FastAPI HTTP transport.
3. **Docs** — human-readable mirror of the specs, plus the brand and content strategy that justifies them.

## Layout

```
studio-brand/
├── schemas/                JSON Schema (draft-07) — the contract
│   └── voice/
├── specs/                  Concrete instances — the actual voice data
│   └── voice/
├── packages/
│   ├── voice-core/         Python lib (models, loader, renderers)
│   └── voice-server/       FastAPI server (HTTP transport)
├── benchmarks/             Voice drift detection (scaffold only today)
├── docs/
│   ├── brand/              foundation, voice playbook, products, source signals
│   ├── content/            strategy
│   └── dev/                architecture
└── apps/                   internal agents & scripts (workspace members)
```

See [`docs/dev/architecture.md`](docs/dev/architecture.md) for the layering rationale.

Pattern adapted from [`protoLabsAI/protoLedger`](https://github.com/protoLabsAI/protoLedger).

## Tooling

- **Python** 3.12+ via [`uv`](https://docs.astral.sh/uv/)
- Workspace members in `packages/*` and `apps/*`

## Quickstart

```bash
uv sync --all-packages

# Validate the specs
uv run voice-validate specs/voice/principles.json
uv run voice-validate specs/voice/surfaces/twitter-single.json

# Run the server
uv run voice-server   # default: 127.0.0.1:8765

# Pull a voice context as an agent would
curl 'http://127.0.0.1:8765/v1/voice/context?surface=twitter-single'

# Run tests
uv run --with pytest --with httpx pytest packages/
```

## Adding a package

```bash
cd packages
uv init --package <name>
```

The workspace root picks it up via `members = ["packages/*", "apps/*"]` in `pyproject.toml`.
