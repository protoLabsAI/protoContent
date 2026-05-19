# studio-brand

Content & branding strategy hub for **protoLabs.studio**.

> Local checkout path may be `studio-content/` (historical); the project name and GitHub repo are `studio-brand`.

Two things live here:

1. **Strategy & decisions** — brand voice, positioning, content strategy, asset guidelines, and the decisions behind them. See `docs/`.
2. **Python packages** — tools, agent skills, and workflows that act on the strategy: content generation, scheduling, community interaction. See `packages/` and `apps/`.

## Layout

```
studio-brand/
├── docs/
│   ├── brand/         brand foundation, voice, positioning
│   ├── content/       content strategy, pillars, cadence
│   ├── voice/         voice guides, lexicon, examples
│   ├── assets/        visual identity references
│   └── decisions/     ADR-style records of brand & content decisions
├── packages/          publishable Python packages (uv workspace members)
└── apps/              internal agents & scripts (uv workspace members, not published)
```

## Tooling

- **Python** 3.12+
- **uv** workspace — `uv sync` from the root pulls everything

## Adding a package

```bash
cd packages
uv init --package <name>
```

The workspace root picks it up via `members = ["packages/*", "apps/*"]` in `pyproject.toml`.
