A gateway puts one OpenAI-compatible endpoint in front of every model you use, local and cloud, so your apps carry one `base_url` and one key instead of a different SDK per provider. This guide stands up a working [LiteLLM](https://github.com/BerriAI/litellm) gateway from nothing: one config file, one container, a first call, then local inference, tracing, and safe keys for other people. It's the hands-on companion to the [blog breakdown](/blog/self-hosting-a-litellm-gateway), which covers *why* each choice is the right one; here we just build it.

## Before you start

You need Docker with Compose, a terminal, and at least one model to route to: either a cloud API key (Anthropic, OpenAI, Google, whatever you have) or a local runtime like vLLM or Ollama already serving a model. Twenty minutes end to end. No code changes in your apps; a gateway is a URL swap, not a rewrite.

## 1. Write a model list

The gateway's whole job is mapping a model *name* your app sends to a backend that answers. You declare that map in `config.yaml`. One entry per model, and enumerate them explicitly—don't reach for a `provider/*` wildcard, because it floods your model list with the provider's entire catalog and routes ambiguously.

```yaml
# config.yaml
model_list:
  - model_name: claude-sonnet
    litellm_params:
      model: anthropic/claude-sonnet-4-6
      api_key: os.environ/ANTHROPIC_API_KEY

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
```

`model_name` is the string your apps will send. `model` is where LiteLLM actually routes it. `os.environ/NAME` reads a value from the process environment at boot, which matters in the next step, because it only resolves if that variable is really present.

## 2. Start the proxy

Run the LiteLLM proxy with your config mounted and the two secrets in its environment. The `os.environ/` references in the config resolve against exactly these variables, so if a key is missing here, it silently becomes empty—an unauthenticated proxy, or a provider call with no key.

```bash
docker run -d --name gateway -p 4000:4000 \
  -v $(pwd)/config.yaml:/app/config.yaml \
  -e LITELLM_MASTER_KEY="sk-$(openssl rand -hex 16)" \
  -e ANTHROPIC_API_KEY="your-real-key" \
  ghcr.io/berriai/litellm:main-stable \
  --config /app/config.yaml --port 4000
```

Pin a stable image tag rather than `latest`. Check it's up: `curl http://localhost:4000/health -H "Authorization: Bearer $LITELLM_MASTER_KEY"`.

## 3. Call it from any OpenAI client

The gateway speaks the OpenAI API, so any OpenAI-compatible client works with two changes: point `base_url` at the gateway, and send the master key. Then you select a backend by changing the *model string*, not the client.

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:4000/v1", api_key="<your master key>")

client.chat.completions.create(
    model="claude-sonnet",  # the model_name from your config
    messages=[{"role": "user", "content": "hello from my own gateway"}],
)
```

That's a working gateway. Everything below makes it worth keeping.

## 4. Add a local model

Point an entry at your local runtime. The one move that saves you pain later: serve the model under a *fixed* name and route to that name, so swapping the underlying weights never changes the string your apps send. With vLLM, launch it with `--served-model-name local` and add:

```yaml
  - model_name: local
    litellm_params:
      model: openai/local            # must match the served name
      api_base: http://vllm:8000/v1
      api_key: os.environ/VLLM_API_KEY   # set to "none" for an open local server
```

Now `model="local"` hits your own hardware at $0, and `model="claude-sonnet"` hits the cloud, through the same endpoint and the same client. Swap the local weights for a smaller model tomorrow and not one caller changes.

## 5. Turn on tracing (optional, worth it)

Add [Langfuse](https://langfuse.com) and every request through the gateway is traced—model, tokens, cost, latency, all with no per-app wiring. Enable the callbacks in your config once the Langfuse keys exist:

```yaml
litellm_settings:
  success_callback: ["langfuse"]
  failure_callback: ["langfuse"]
```

Order matters: turn the callbacks on *after* the Langfuse project keys are set, or a tracing error can take down the request it was only meant to observe. Three Langfuse setup facts that will otherwise cost you an hour: its Postgres must run in UTC (`TZ=UTC`, `PGTZ=UTC`), its encryption key must be exactly 64 hex characters, and, like all passwords in the stack, generate them with `openssl rand -hex`, never `-base64`, because `+` and `/` break the database connection URL.

## 6. Hand out scoped keys, not the master key

The master key is admin. It mints and revokes other keys and should never leave your secret store. Give everyone else a *virtual key*, scoped at creation to specific models, a budget, a rate limit, and an expiry:

```bash
curl -X POST http://localhost:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -d '{"key_alias":"teammate","max_budget":25,"duration":"30d","models":["local","claude-sonnet"]}'
```

That key auto-disables when its cloud budget is spent, can't touch models you didn't list, and expires on its own. Onboarding someone becomes two things: the base URL and a scoped key. Local models cost them nothing; cloud spend draws down a cap you set.

## The five things that bite

Everything here is the happy path. These are the failures that hide behind confusing errors:

1. **Wildcards leak catalogs.** `provider/*` floods your model list and routes ambiguously. Enumerate.
2. **`os.environ/` needs the variable actually present.** A missing var resolves to empty, not an error, leaving an unauthenticated proxy that looks fine until it isn't.
3. **Passwords must be hex.** `openssl rand -base64` produces `+`, `/`, and `=`, which break Postgres connection URLs. Use `-hex` everywhere.
4. **Serve local models under a stable name.** `--served-model-name local` means swapping weights never touches a caller.
5. **Langfuse has three: UTC Postgres, a 64-hex encryption key, callbacks enabled only after the keys exist.**

## Where to go next

You have one endpoint, one key format, local and cloud behind the same call, traces and cost for free, and revocable scoped keys for anyone you share it with. The [blog breakdown](/blog/self-hosting-a-litellm-gateway) walks the reasoning behind each of these choices and the five failures we hit building ours.

Want an agent on it too? [Run Claude Code on your own model](/learn/run-claude-code-on-your-own-model) points Claude Code at this same gateway with a one-word launcher, while your normal `claude` keeps its claude.ai login.
