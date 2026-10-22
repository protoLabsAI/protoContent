Your [LiteLLM gateway](/learn/set-up-your-own-llm-gateway) can serve Claude Code, not just OpenAI clients. Its `/v1/messages` endpoint speaks Anthropic's API and translates it for whatever model sits behind it, tool calls included. By the end you'll have `myclaude`, a one-word command that runs Claude Code on your own model. Your normal `claude` keeps its claude.ai login.

Anthropic doesn't officially support non-Claude models behind a gateway. Conversations and tool calls work (we tested on a Qwen-family model), but newer Claude Code features may not. The last section covers what broke for us.

Below, `$GW` is your gateway's root URL, and `protolabs/smart` and `protolabs/fast` are our model names. Use yours.

## 1. Store the key in the Keychain

Use a [scoped virtual key](/learn/set-up-your-own-llm-gateway), not your master key, and keep it out of dotfiles:

```bash
security add-generic-password -U -a "$USER" -s myclaude-gateway -w '<your-gateway-key>'
```

## 2. Check the gateway can call tools

If the gateway can't return a tool call, Claude Code won't work either, and curl's errors are easier to read. Save this helper as `gw-curl` and `chmod +x` it. It sends the key from the Keychain without putting it on screen or in your history:

```bash
#!/bin/zsh
security find-generic-password -s "${MYCLAUDE_KEY_SERVICE:-myclaude-gateway}" -w \
  | sed 's/^/Authorization: Bearer /' \
  | curl -sS -H @- "$@"
```

Then ask for one tool call:

```bash
./gw-curl --max-time 90 "$GW/v1/messages" -H 'content-type: application/json' \
  -d '{"model":"protolabs/smart","max_tokens":4096,
       "tools":[{"name":"get_weather","description":"Get the current weather for a city",
                 "input_schema":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"]}}],
       "messages":[{"role":"user","content":"What is the weather in Paris right now? Use the tool."}]}' \
  | jq '{stop_reason, content: [.content[] | {type, name, input}]}'
```

![The tool probe in a terminal: stop_reason tool_use, a thinking block, then a get_weather tool_use block with input city Paris](/learn/claude-code-gateway/probe-tool-call.png)

You want `stop_reason: "tool_use"` and a `tool_use` block. If you get text describing a tool call instead, turn on tool calling for that model in your inference server. Keep `max_tokens` generous: a reasoning model can spend a small budget thinking and return nothing.

## 3. Look up your model's limits

Claude Code assumes a 200K context window for a model it doesn't know. If yours is smaller, it compacts too late and the gateway rejects the request. Ask the gateway for the real numbers:

```bash
./gw-curl "$GW/model/info" | jq -c '[.data[] | select(.model_name=="protolabs/smart")
  | .model_info | {max_input_tokens, max_output_tokens}] | unique[]'
```

```json
{"max_input_tokens":196608,"max_output_tokens":32000}
```

You'll put those two numbers in the launcher.

## 4. Write the launcher

Save this as `myclaude` on your `PATH` (for example `~/.local/bin/myclaude`), `chmod +x` it, and edit the top block:

```bash
#!/bin/zsh
# myclaude: Claude Code on your own model, through your LiteLLM gateway.
# Your normal `claude` keeps its claude.ai login; this one gets its own config dir.
#
#   myclaude              # bypass mode (no tool-approval prompts)
#   myclaude --safe       # keep the normal permission prompts for this run
#   MYCLAUDE_MODEL=other-model myclaude   # switch gateway model per run

# ---- edit these for your gateway --------------------------------------------------------
gateway=${MYCLAUDE_BASE_URL:-https://your-gateway.example.com}   # the root, NOT .../v1
model=${MYCLAUDE_MODEL:-your-model}                   # a model_name on your gateway
fast=${MYCLAUDE_FAST_MODEL:-your-fast-model}                # background / "haiku" slot
service=${MYCLAUDE_KEY_SERVICE:-myclaude-gateway}          # Keychain item holding the key
# From GET /model/info on your gateway:
max_context=${MYCLAUDE_MAX_CONTEXT:-196608}
max_output=${MYCLAUDE_MAX_OUTPUT:-32000}
# -----------------------------------------------------------------------------------------

key=$(security find-generic-password -s "$service" -w 2>/dev/null)
if [[ -z $key ]]; then
  print -u2 "myclaude: no '$service' key in the Keychain. Add it with:"
  print -u2 "  security add-generic-password -U -a \"\$USER\" -s $service -w '<your-gateway-key>'"
  exit 1
fi

export CLAUDE_CONFIG_DIR="$HOME/.claude-myclaude"
export ANTHROPIC_BASE_URL="$gateway"
export ANTHROPIC_AUTH_TOKEN="$key"   # sent as Authorization: Bearer
unset ANTHROPIC_API_KEY CLAUDE_CODE_OAUTH_TOKEN

export ANTHROPIC_MODEL="$model"
export ANTHROPIC_DEFAULT_OPUS_MODEL="$model"
export ANTHROPIC_DEFAULT_SONNET_MODEL="$model"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="$fast"
export CLAUDE_CODE_SUBAGENT_MODEL="$model"

export CLAUDE_CODE_MAX_CONTEXT_TOKENS="$max_context"
export CLAUDE_CODE_MAX_OUTPUT_TOKENS="$max_output"

export CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS=1
export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1

if [[ $1 == --safe ]]; then
  shift
  exec claude "$@"
fi
exec claude --dangerously-skip-permissions "$@"
```

The launcher:

- Points Claude Code at the gateway root (Claude Code adds `/v1/messages` itself) and sends the key as a Bearer token, which is what LiteLLM expects.
- Sets every model slot, so background work and subagents don't ask your gateway for a Claude model name it doesn't serve.
- Turns off Claude-only beta features and telemetry.
- Uses its own config dir, so sessions and settings stay apart from your normal Claude Code.

It runs with `--dangerously-skip-permissions`, so tools run without asking. That's fine on your own machine with a model you trust. Otherwise run `myclaude --safe`.

## 5. Skip the first-run screens

A new config dir starts with onboarding and the bypass-mode warning. Pre-answer both:

```bash
mkdir -p ~/.claude-myclaude
[ -f ~/.claude-myclaude/.claude.json ] || echo '{"hasCompletedOnboarding": true}' > ~/.claude-myclaude/.claude.json
[ -f ~/.claude-myclaude/settings.json ] || echo '{"skipDangerousModePermissionPrompt": true}' > ~/.claude-myclaude/settings.json
```

## 6. Run it

```bash
myclaude -p "Reply with exactly: myclaude is working"
```

![myclaude -p in a terminal: the unrecognized_model line, then "myclaude is working"](/learn/claude-code-gateway/first-run.png)

The `unrecognized_model` line just means Claude Code doesn't know your model's name. Ignore it.

Now run `myclaude` on its own and ask it to do something with files. That's the full loop: your model picks a tool, Claude Code runs it, and the model answers from the result.

![Interactive Claude Code on protolabs/smart: it lists the folder, reads hello.txt and answers from the result, with bypass permissions on](/learn/claude-code-gateway/interactive-session.png)

## What broke for us

Most client-side problems are already handled by the launcher. These are on the gateway side.

**Slow turns on several replicas.** Each turn landing on a different replica means the whole conversation is processed again. Turn on session affinity; Claude Code already sends a session id with every request:

```yaml
router_settings:
  optional_pre_call_checks: ["session_affinity"]
```

**All Claude Code traffic on one replica.** On LiteLLM 1.83.14, `least-busy` routing didn't spread `/v1/messages` requests at all, and that route also dropped `thinking`. Two settings fixed both:

```yaml
litellm_settings:
  use_chat_completions_url_for_anthropic_messages: true
router_settings:
  routing_strategy: simple-shuffle
```

**The whole model goes down after a burst.** Claude Code sends 50–115k-token prompts. A burst can time out every replica at once, and LiteLLM then takes them all out of rotation. Raise the timeout tolerance with `router_settings.allowed_fails_policy.TimeoutErrorAllowedFails`.

**Empty replies.** A reasoning model sometimes stops mid-thought and returns nothing. We saw it on about 4% of long-context calls and added a gateway callback that retries them.

**Things change on upgrade.** Pin your LiteLLM image version, and re-run the step 2 check before you move the pin.

## Next

- Turn on [Langfuse tracing](/learn/set-up-your-own-llm-gateway) to see every `myclaude` turn with its tokens, latency and full prompt.
- Give each launcher its own [scoped key](/learn/set-up-your-own-llm-gateway) with its own budget.
- Try another model for one session: `MYCLAUDE_MODEL=other-model myclaude`.
