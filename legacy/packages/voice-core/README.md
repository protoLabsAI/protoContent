# voice-core

Spec-driven brand voice for protoLabs.studio.

Loads the voice specs at `specs/voice/` (validated against `schemas/voice/`) and renders them into formats other tools consume — most importantly a system prompt for LLM agents drafting copy in the studio voice.

## Install

```bash
uv sync                       # from the workspace root
```

## Use

```python
from voice_core import load_voice_config, render_system_prompt

cfg = load_voice_config()
prompt = render_system_prompt(cfg, surface_id="twitter-single")
print(prompt)
```

## Validate a spec

```bash
uv run voice-validate specs/voice/principles.json
uv run voice-validate specs/voice/surfaces/twitter-single.json
```

## Layout

```
voice-core/
├── src/voice_core/
│   ├── models.py        # Pydantic models mirroring schemas/voice/*.schema.json
│   ├── loader.py        # specs/voice/ → VoiceConfig
│   ├── validate.py      # CLI: validate one spec file
│   └── renderers/
│       └── system_prompt.py
└── tests/
```

## Layering

```
specs/                       (JSON data — source of truth)
   │
   ▼
voice-core (this package)    (Pydantic types + loader + renderers)
   │
   ▼
voice-server (HTTP API)      (FastAPI; depends on voice-core)
   │
   ▼
benchmarks/, agents, tools   (consumers — over HTTP or via direct import)
```

When the schemas change, update the Pydantic models in `models.py` in the same commit. There's no codegen — these are small enough to keep in sync by hand.
