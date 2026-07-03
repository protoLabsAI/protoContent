> **TL;DR** — Every LLM call in the studio goes through one self-hosted [LiteLLM](https://github.com/BerriAI/litellm) gateway: a single OpenAI-compatible endpoint in front of local vLLM, Ollama, and six cloud providers, with Langfuse tracing and Infisical secrets behind it. The payoff isn't the architecture diagram. It's that every app carries one `base_url` and one key format, and gets cost tracking and traces for free. Here's the stack, the five things that actually broke while standing it up, and what we'd tell you to copy.

## The problem a gateway kills

Without a gateway, every app that touches a model carries its own provider decision: which SDK, which key, which base URL, which retry logic, which cost meter. Swap a model and you touch code. Add a provider and you add a dependency. Nobody can answer "what did we spend on Claude last week" without grepping five repos.

The gateway collapses all of that into one endpoint. Point any OpenAI-compatible client at it and change the *model string*, not the client:

```python
from openai import OpenAI

client = OpenAI(base_url="https://<gateway>/v1", api_key="sk-<scoped-key>")

# local model on our own hardware ($0)
client.chat.completions.create(model="local", messages=[...])

# a frontier API: same client, same call, different string
client.chat.completions.create(model="claude-sonnet-4-6", messages=[...])
```

One base URL, one auth scheme, one place that meters spend and writes traces. Model routing becomes config—not code.

## The stack

| Layer | What it is | Why it's there |
|---|---|---|
| **LiteLLM proxy** | The OpenAI-compatible endpoint on `:4000` | Routes `model` strings to local or cloud backends |
| **vLLM** | Local inference, served as `local` | The $0 default; a 9B runs ~112 tok/s on our A6000 |
| **Cloud providers** | Anthropic, OpenAI, Google, Groq, xAI, OpenRouter | Reach for a frontier model with one string change |
| **Langfuse v3** | Traces, token counts, cost, latency | Every request is observable without app-side wiring |
| **Infisical** | Machine-identity secret injection | No provider keys on disk in production |

The one non-obvious routing choice: vLLM is always launched with `--served-model-name local`, so the model string the gateway sends is stable no matter which weights are loaded underneath. Swap the 9B for a 4B and callers don't change a line. Even our internal agents ride the same routing—a QA agent and a research agent are registered as models (`quinn`, `protoresearcher`) pointing at their own `/v1`, so "call an agent" and "call a model" are the same API call.

## What actually broke

The happy-path README is the easy part. Standing this up produced five failures worth naming, because they're the ones you'll hit too.

**Wildcards leak entire catalogs.** The first config used `vllm/*` and `openrouter/*` to "just expose everything." OpenRouter's wildcard flooded the model list with hundreds of external models, and the vLLM wildcard passed the requested name through literally. The fix was to drop wildcards and enumerate: one `local` alias plus an explicit list of cloud models. Your model list is a menu, not a mirror of every provider's catalog.

**`openai/auto` 404s against vLLM.** Because vLLM serves under a fixed name, routing it as `openai/auto` sent `auto` as the literal model name and vLLM returned 404. The provider prefix has to name the served model: `openai/local`. Small, but it's a dead endpoint until you get it right.

**`os.environ/` only resolves if the var is really in the container.** LiteLLM lets you write `master_key: os.environ/LITELLM_MASTER_KEY` in the config. That silently resolves to nothing if the variable isn't in the proxy's environment, which leaves the proxy effectively unauthenticated. Early on we hardcoded the key as a stopgap, then moved it back to `os.environ/` once secret injection was actually passing it in. The config syntax was never the problem; the missing environment was.

**Passwords must be hex-only.** Generate a database password with `openssl rand -base64` and the `+`, `/`, and `=` characters break the PostgreSQL connection URL LiteLLM and Langfuse build. Use `openssl rand -hex` for every password in the stack. This one costs an hour if you don't know it, because the failure looks like a connection bug, not a character-set bug.

**Langfuse has three config landmines.** Its Postgres must run in UTC (`TZ=UTC`, `PGTZ=UTC`) or timestamps drift; its encryption key must be *exactly* 64 hex characters; and its callbacks fail loudly if you enable them before the project keys exist. We disable tracing callbacks until the keys are set, then turn them on. Tracing that crashes the gateway is worse than no tracing.

## Secrets without keys on disk

Production runs zero provider keys on the filesystem. `start.sh` authenticates to Infisical with a machine identity (Universal Auth), then wraps the launch:

```bash
infisical run --projectId=<id> --env=prod -- docker compose up -d
```

Infisical injects every secret as an environment variable, Compose substitutes `${VAR}` into the services, and LiteLLM's `os.environ/` config reads them at boot. The only credential on the box is the machine identity itself, at `~/.config/gateway/identity`, mode 600. Rotating a provider key is a change in one dashboard and a restart, not a redeploy.

## Access is scoped virtual keys

The master key never leaves Infisical. Everyone else gets a *virtual key* minted off it, scoped at creation:

```bash
curl -X POST https://<gateway>/key/generate -H "Authorization: Bearer $MASTER" \
  -d '{"key_alias":"josh-personal","max_budget":50,"duration":"30d",
       "models":["local","claude-sonnet-4-6","gemini-2.5-flash"]}'
```

That key is budget-capped (cloud spend auto-disables at the limit), model-restricted, rate-limited, and expiring. Onboarding someone is two things: a base URL and a scoped key. Local models cost them nothing; cloud models draw down a budget you set. The endpoint sits behind a Cloudflare tunnel with Access on the admin UI, so there's network auth on top of the application auth and no port is directly exposed.

## What we'd tell you to copy

1. **Enumerate your models, don't wildcard them.** The model list is a curated menu. Wildcards leak catalogs and route ambiguously.
2. **Serve local inference under a stable name.** `--served-model-name local` means swapping weights never touches a caller.
3. **Generate every password with `openssl rand -hex`.** Base64 characters break connection URLs, and the failure won't tell you that.
4. **Inject secrets, never write them to disk.** A machine identity plus `os.environ/` config keeps zero provider keys on the box.
5. **Hand out scoped virtual keys, guard the master key.** Budget, model, and rate limits per key turn "share access" into a safe, revocable default.

The gateway is the least glamorous layer in the studio and the one every other repo leans on. One endpoint, one key format, cost and traces for free. That's the whole return.

Want to stand one up yourself? The step-by-step is in [Set up your own LLM gateway](/learn/set-up-your-own-llm-gateway) on `/learn`—config to first call to scoped keys in about twenty minutes.
