# voice-server

FastAPI server exposing `voice-core` over HTTP. The transport layer for spec-driven brand voice.

Any consumer — a Claude Code agent, an OpenCode agent, a benchmark harness, a content-drafting tool, a third-party prototype — points at this server to get the voice.

## Run

```bash
# from the workspace root
uv sync --all-packages
uv run voice-server
```

Defaults: `127.0.0.1:8765`. Override with `VOICE_SERVER_HOST` / `VOICE_SERVER_PORT`. Set `VOICE_SERVER_RELOAD=1` for autoreload in dev.

## Endpoints

```
GET /healthz                             # liveness

GET /v1/voice/principles                 # all principles
GET /v1/voice/principles?kind=voice      # filter by kind (voice | north-star)

GET /v1/voice/lexicon                    # all lexicon entries
GET /v1/voice/lexicon?rule=avoid         # filter by rule (use | avoid)

GET /v1/voice/surfaces                   # index — id, name, channel, role
GET /v1/voice/surfaces/{id}              # full surface template
                                         # 404 if not found

GET /v1/voice/context                    # composed system prompt (text/plain)
GET /v1/voice/context?surface=twitter-single
                                         # composed prompt + surface rules + examples

GET /v1/voice/config                     # whole VoiceConfig in one payload
```

OpenAPI docs at `/docs`. ReDoc at `/redoc`.

## The shape of a consumer

```python
import httpx

prompt = httpx.get(
    "http://127.0.0.1:8765/v1/voice/context",
    params={"surface": "twitter-single"},
).text

response = anthropic.messages.create(
    model="claude-opus-4-5",
    system=prompt,
    messages=[{"role": "user", "content": "Draft a release post for protoMaker 0.7"}],
)
```

Or via the Python lib if you'd rather skip the network:

```python
from voice_core import load_voice_config, render_system_prompt
prompt = render_system_prompt(load_voice_config(), surface_id="twitter-single")
```

## Why HTTP?

So harnesses can hit it from any language, so benchmarks can run against a paused/swapped voice config without restarting consumers, and so we can wrap auth/observability around the API as a single surface later.
