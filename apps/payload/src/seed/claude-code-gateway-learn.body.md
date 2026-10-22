Your [LiteLLM gateway](/learn/set-up-your-own-llm-gateway) already answers OpenAI clients. It can answer Claude Code too: LiteLLM's `/v1/messages` endpoint speaks Anthropic's Messages API and translates it to whatever backend sits behind it, tool calls included. This guide ends with a one-word command, `myclaude`, that starts Claude Code on your own model through your own gateway. Your normal `claude` keeps its claude.ai login and never notices.

One honest caveat up front. Anthropic's gateway documentation says non-Claude models behind a gateway aren't officially supported. A plain conversation and real tool calls work (everything below was run against a Qwen-family model behind LiteLLM), but newer Claude Code features can misbehave on a model they weren't built for. The section on the things that bite covers the ones we hit and how we got around them.

## Before you start

- A running LiteLLM proxy with a virtual key. If you don't have one yet, [set up your own LLM gateway](/learn/set-up-your-own-llm-gateway) first. This guide doesn't repeat the proxy setup.
- A model behind it that can call tools. A vLLM-served instruct model with tool calling switched on works.
- Claude Code installed (`claude --version`). The output below came from 2.1.304.
- macOS for the Keychain step. On Linux, swap in `secret-tool` or `pass` wherever the scripts call `security`, and change the zsh-only `print -u2` lines to `echo … >&2` if you use bash.

In the commands below, `$GW` is your gateway's root URL (`export GW=https://your-gateway.example.com`), and the model names `protolabs/smart` and `protolabs/fast` are ours. Use your own `model_name`s.

## 1. Store the key in the Keychain

Keep the gateway key out of dotfiles and out of the launcher. Put it in the OS keychain once:

```bash
security add-generic-password -U -a "$USER" -s myclaude-gateway -w '<your-gateway-key>'
```

Use a scoped virtual key here, not your master key (see [scoped keys](/learn/set-up-your-own-llm-gateway)). If you'd rather the key not land in your shell history, put `-w` last with no value and `security` will prompt you for it.

## 2. Probe `/v1/messages` before you touch Claude Code

If the gateway can't do Anthropic Messages with tools, nothing Claude Code does will work, and its errors will be harder to read than curl's. Send two requests: a plain one, then one with a single tool.

We use a tiny helper, `gw-curl`, that reads the key from the Keychain (step 1) and passes it to curl as a header on stdin, so the key never appears on screen, in your shell history or in `ps`. Save it as `gw-curl` in your working directory and `chmod +x gw-curl`:

```bash
#!/bin/zsh
# gw-curl: curl the gateway with the key from the Keychain.
security find-generic-password -s "${MYCLAUDE_KEY_SERVICE:-myclaude-gateway}" -w \
  | sed 's/^/Authorization: Bearer /' \
  | curl -sS -H @- "$@"
```

A plain message:

```bash
./gw-curl --max-time 60 "$GW/v1/messages" -H 'content-type: application/json' \
  -d '{"model":"protolabs/smart","max_tokens":2048,
       "messages":[{"role":"user","content":"Reply with one short sentence: are you ready?"}]}' \
  | jq '{stop_reason, content: [.content[] | {type, text}], usage}'
```

```json
{
  "stop_reason": "end_turn",
  "content": [
    {
      "type": "text",
      "text": "\n\nYes, I'm ready!"
    }
  ],
  "usage": {
    "input_tokens": 50,
    "output_tokens": 22,
    "total_tokens": 72
  }
}
```

Note the `max_tokens` of 2048 for a one-sentence answer. A thinking model spends tokens on reasoning before it writes anything, and a tight budget can leave you with nothing but `"\n\n"`. Give probes a realistic budget.

Now one tool. A `tool_use` block in the reply is what makes Claude Code's tools work:

```bash
./gw-curl --max-time 90 "$GW/v1/messages" -H 'content-type: application/json' \
  -d '{"model":"protolabs/smart","max_tokens":4096,
       "tools":[{"name":"get_weather","description":"Get the current weather for a city",
                 "input_schema":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"]}}],
       "messages":[{"role":"user","content":"What is the weather in Paris right now? Use the tool."}]}' \
  | jq '{stop_reason, content: [.content[] | {type, name, input}]}'
```

![The tool probe in a terminal: stop_reason tool_use, a thinking block, then a get_weather tool_use block with input city Paris](/learn/claude-code-gateway/probe-tool-call.png)

A `thinking` block before the tool call is normal for a reasoning model.

`stop_reason: "tool_use"` and a `tool_use` block with well-formed `input` means you can move on. If you get text describing a tool call instead, tool calling isn't switched on for that model in your inference server.

## 3. Read your model's real limits

Claude Code doesn't know your model's name, so it assumes a 200K context window. If your real window is smaller, auto-compaction fires too late and the gateway rejects the request. Ask the gateway:

```bash
./gw-curl --max-time 20 "$GW/model/info" \
  | jq '[.data[] | select(.model_name=="protolabs/smart" or .model_name=="protolabs/fast")
         | {model_name, max_input_tokens: .model_info.max_input_tokens,
            max_output_tokens: .model_info.max_output_tokens}] | unique'
```

```json
[
  {
    "model_name": "protolabs/fast",
    "max_input_tokens": 196608,
    "max_output_tokens": 32000
  },
  {
    "model_name": "protolabs/smart",
    "max_input_tokens": 196608,
    "max_output_tokens": 32000
  }
]
```

Write those two numbers down for the launcher.

## 4. Write the launcher

Use a small script on your `PATH`, not an `alias` line. A script works from non-interactive shells and from other scripts, and an alias doesn't. (Under cron or SSH the login Keychain may be locked, so the key lookup fails there.) Save this as `myclaude` somewhere on your `PATH` (for example `~/.local/bin/myclaude`) and `chmod +x` it:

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

What each block does:

- **Base URL and credential.** `ANTHROPIC_BASE_URL` is the gateway root, because Claude Code appends `/v1/messages` itself. `ANTHROPIC_AUTH_TOKEN` goes out as `Authorization: Bearer`, which is what LiteLLM virtual keys expect. Unsetting `ANTHROPIC_API_KEY` and `CLAUDE_CODE_OAUTH_TOKEN` stops a stray credential in your environment from being sent instead. These variables apply to this process only, so your claude.ai login is untouched.
- **Every model slot.** Claude Code asks for different models for different jobs: the main loop, the Opus and Sonnet aliases, a fast background model, and subagents. Set all five, or some calls will ask your gateway for a Claude model name it doesn't serve.
- **The real limits** from step 3, so compaction happens before the gateway refuses the request.
- **The two flags.** `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS=1` drops the pre-release beta features. `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` stops telemetry and auto-update calls, which have nowhere useful to go on this setup.
- **Its own config dir**, so sessions, settings and history stay apart from your normal Claude Code.

**About bypass mode.** The last line runs with `--dangerously-skip-permissions`, so Claude Code runs tools without asking. That's reasonable in a disposable sandbox or on a personal machine you trust, with a model you trust. It's a bad idea on a shared machine, in a directory holding credentials, or with a model you're still evaluating, because a confused model then has your shell. If any of that applies, run `myclaude --safe`, or delete the last two branches and keep plain `exec claude "$@"`.

## 5. Seed the separate config dir

A fresh config dir starts with the first-run screens your main config already answered: onboarding, and the bypass-mode warning if you use it. Pre-answer them:

```bash
mkdir -p ~/.claude-myclaude
[ -f ~/.claude-myclaude/.claude.json ] || echo '{"hasCompletedOnboarding": true}' > ~/.claude-myclaude/.claude.json
[ -f ~/.claude-myclaude/settings.json ] || echo '{"skipDangerousModePermissionPrompt": true}' > ~/.claude-myclaude/settings.json
```

The `[ -f … ] ||` guards keep a re-run from wiping a config dir you've already used. Leave out the last line if you'll always run with `--safe`.

## 6. First run, then a real tool call

A one-shot run first:

```bash
myclaude -p "Reply with exactly: myclaude is working"
```

```text
[claude-code:unrecognized_model] {"model":"protolabs/smart","query_source":"sdk"}


myclaude is working
```

![myclaude -p in a terminal: the unrecognized_model line, then "myclaude is working"](/learn/claude-code-gateway/first-run.png)

The first line is expected. Claude Code prints it for any model name it doesn't recognise, and it's harmless. (The blank lines before the reply come from the model, not Claude Code.)

Now make it use a tool. `--output-format stream-json` lets you see the tool call itself, not just the answer:

```bash
mkdir -p /tmp/myclaude-demo && cd /tmp/myclaude-demo
printf 'hello from myclaude\n' > hello.txt && printf '# demo\n' > README.md
myclaude -p "Use the Bash tool to run: ls" --output-format stream-json --verbose \
  | jq -c 'select(.type=="assistant") | .message.content[]
           | select(.type=="tool_use" or .type=="text") | {type, tool: .name, input, text}'
```

```text
[claude-code:unrecognized_model] {"model":"protolabs/smart","query_source":"sdk"}
{"type":"tool_use","tool":"Bash","input":{"command":"ls","description":"List files in current directory"},"text":null}
{"type":"text","tool":null,"input":null,"text":"\n\nHere are the files in the current directory:\n\n- `hello.txt`\n- `README.md`"}
```

On one of our runs the model first emitted a `Bash` call with empty `input`, which Claude Code rejected, and then retried with the right command in the same turn. If you see an `"input":{}` line before the real call, that's the model correcting itself, not a setup problem.

Your model picked the Bash tool, Claude Code ran it, and the result went back to the model, which answered from it. That's the full loop. From here, `myclaude` on its own opens the normal interactive Claude Code, running on your model:

![Interactive Claude Code on protolabs/smart: it lists the folder, reads hello.txt and answers from the result, with bypass permissions on](/learn/claude-code-gateway/interactive-session.png)

## The things that bite

Everything above is the happy path. These are the failures that hide behind confusing errors, gateway side first.

### Gateway side

1. **Empty replies from a thinking model.**
   *Symptom:* HTTP 200, but the content is empty or just `"\n\n"`. *Cause:* either the reasoning ate the whole `max_tokens` budget, or the model sampled end-of-sequence while still inside its `<think>` block. We saw that on roughly 4% of long-context calls. *Fix:* give probes a realistic `max_tokens`. For the mid-think stop, we added a gateway callback that detects an empty reply and re-issues it as a continuation.

2. **"No deployments available" after a burst.**
   *Symptom:* every request fails at once, and then the whole model group stays down for a while. *Cause:* Claude Code sends 50–115k-token prompts. A burst of them can fill the KV cache on every replica, they all time out together, and LiteLLM's default `allowed_fails` takes every deployment out of rotation. *Fix:* give timeouts their own, higher tolerance with `router_settings.allowed_fails_policy.TimeoutErrorAllowedFails`, so a slow burst doesn't count as a dead pool.

3. **Slow turns on a multi-replica pool.**
   *Symptom:* every turn takes as long as the first, even though the history barely changed. *Cause:* least-busy or shuffle routing sends consecutive turns to different replicas, and each one re-prefills the whole conversation from scratch. *Fix:* turn on session affinity so a conversation stays on one deployment:

   ```yaml
   router_settings:
     optional_pre_call_checks: ["session_affinity"]
   ```

   This works for Claude Code without client changes. We pointed it at a local listener and logged what it sends: every request carries an `X-Claude-Code-Session-Id` header, the same id for every turn of a session. LiteLLM's routing docs list `x-claude-code-session-id` among the headers session affinity reads. The feature is recent, so check that your pinned LiteLLM version has it before relying on it (1.83.14 does).

   Also check that your `/v1/messages` traffic spreads across replicas at all. On LiteLLM 1.83.14 with an `openai/` backend it didn't for us: `least-busy` never saw in-flight load on that route, so every Claude Code request landed on the first replica, and the route went through the Responses API, which dropped `thinking`. Two settings fixed both:

   ```yaml
   litellm_settings:
     use_chat_completions_url_for_anthropic_messages: true
   router_settings:
     routing_strategy: simple-shuffle   # affinity then pins each session after its first pick
   ```

   To check yours, fire a few concurrent requests and compare each replica's request counter (vLLM's `vllm:request_success_total`).

4. **Structured output rejected by a fallback.**
   *Symptom:* requests that worked on your primary model fail once they fall back to another provider, with an error about `response_format`. *Cause:* that provider doesn't accept `response_format: json_schema`. *Fix:* downgrade structured output per deployment for that fallback. Claude Code itself won't trigger this with the launcher above (the betas flag keeps its structured-output feature off), but other clients on the same gateway will.

5. **Behaviour changes after an upgrade.**
   *Symptom:* something that worked last week breaks after the proxy restarts. *Cause:* the Anthropic adapter and router internals change between LiteLLM releases. *Fix:* pin the image by version or digest (we run `1.83.14-stable.patch.3`), and re-run the step 2 probes before you move the pin.

### Client side

6. **404 on every request.**
   *Symptom:* Claude Code fails right away with not-found errors. *Cause:* `ANTHROPIC_BASE_URL` ends in `/v1`, and Claude Code appends `/v1/messages` to it. *Fix:* use the gateway root.

7. **401s, or a one-time approval prompt.**
   *Symptom:* auth errors, or an interactive question about using an API key. *Cause:* `ANTHROPIC_API_KEY` is sent as `x-api-key` and has to be approved once in interactive mode, while LiteLLM virtual keys arrive as `Authorization: Bearer`. *Fix:* `ANTHROPIC_AUTH_TOKEN` for the gateway key, and `unset ANTHROPIC_API_KEY` in the launcher.

8. **Subagents or background calls fail.**
   *Symptom:* the main conversation works, but the Task tool, title generation or other background work errors with an unknown model. *Cause:* only `ANTHROPIC_MODEL` was set, so the other slots still ask for Claude model names. *Fix:* set all five slots (step 4).

9. **Context-length errors deep into a session.**
   *Symptom:* a long session suddenly fails with a context-length error from the gateway. *Cause:* Claude Code assumed a 200K window for an unknown model name and didn't compact in time. *Fix:* `CLAUDE_CODE_MAX_CONTEXT_TOKENS` and `CLAUDE_CODE_MAX_OUTPUT_TOKENS` from `/model/info`.

10. **Requests rejected over Claude-only fields.**
    *Symptom:* errors naming a beta, or a body field your backend doesn't know. *Cause:* Claude Code enables pre-release features that only Anthropic's API understands. *Fix:* `CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS=1`. If the upstream rejects adaptive `thinking`, Claude Code retries without it and stays off it for the rest of the session. You don't need to do anything for that.

11. **Your normal Claude Code got mixed up with this one.**
    *Symptom:* gateway sessions show up in your normal history, or the first `myclaude` run stops on onboarding screens. *Cause:* both share `~/.claude`, or the new dir was never seeded. *Fix:* `CLAUDE_CONFIG_DIR=~/.claude-myclaude` plus the two pre-seeded files (step 5).

12. **The key turns up in a dotfile or a repo.**
    *Symptom:* `export ANTHROPIC_AUTH_TOKEN=...` sitting in `.zshrc`, or a launcher committed with the key inline. *Cause:* convenience. *Fix:* keep it in the Keychain and read it in the launcher. Use a script on `PATH` rather than an `alias` line, so the launcher also works from non-interactive shells and scripts.

13. **The `unrecognized_model` line.**
    *Symptom:* every run prints `[claude-code:unrecognized_model] {"model":"…"}`. *Cause:* Claude Code doesn't know your model's name. *Fix:* nothing. It's harmless.

## Where to go next

- **Trace it.** If your gateway has [Langfuse tracing](/learn/set-up-your-own-llm-gateway) on, every `myclaude` turn shows up with tokens, latency and the full prompt. That's the fastest way to see what an agent's 100k-token prompt really contains.
- **Give each alias its own scoped key.** Mint a [virtual key](/learn/set-up-your-own-llm-gateway) per launcher, limited to the models it uses and with its own budget, so spend and revocation stay per tool.
- **Add a second alias per model.** Copy the launcher to `mycoder` with `MYCLAUDE_MODEL` pointing at a coding model and its own config dir, or just run `MYCLAUDE_MODEL=other-model myclaude` for one session.
