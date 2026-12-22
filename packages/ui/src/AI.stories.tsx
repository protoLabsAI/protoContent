import type { Meta, StoryObj } from "@storybook/react";
import { useRef, useState } from "react";
import {
  Conversation,
  Message,
  MessageActions,
  MessageAction,
  PromptInput,
  Reasoning,
  CodeBlock,
  ToolCard,
  ToolSection,
  Suggestion,
  StreamingCursor,
  TypingIndicator,
} from "./ai";
import type { PromptAttachment } from "./ai";

const meta: Meta = { title: "Components/AI" };
export default meta;
type Story = StoryObj;

// ── Shared avatar helpers ────────────────────────────────────────────────────
const BotAvatar = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <rect x="4" y="8" width="16" height="12" rx="2" />
    <path d="M12 8V4H8M2 14h2M20 14h2M9 13v2M15 13v2" />
  </svg>
);
const UserAvatar = () => (
  <span style={{ fontWeight: 600, fontSize: "0.7rem", color: "var(--pl-color-fg-muted)" }}>JM</span>
);

// ── Full conversation demo ────────────────────────────────────────────────────
/** A realistic conversation thread: user message, assistant with reasoning +
 *  tool call + code block, then a streaming reply in progress. */
export const FullConversation: Story = {
  parameters: { layout: "fullscreen" },
  render: () => {
    function Demo() {
      const [input, setInput] = useState("");
      const [loading, setLoading] = useState(false);
      const submit = () => {
        if (!input.trim()) return;
        setLoading(true);
        setInput("");
        setTimeout(() => setLoading(false), 3000);
      };
      return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh", maxWidth: 740, margin: "0 auto" }}>
          <Conversation style={{ flex: 1, minHeight: 0 }}>
              <Message role="user" avatar={<UserAvatar />}>
                How does the ORBIS voice agent route tool calls at runtime?
              </Message>

              <Message role="assistant" avatar={<BotAvatar />}>
                <Reasoning defaultOpen>
                  {`The user is asking about runtime tool call routing in ORBIS. I need to explain the streaming pipeline and how the router decides which tool to invoke based on the active session context and the incoming audio transcription.`}
                </Reasoning>
                <p style={{ margin: "8px 0" }}>
                  ORBIS routes tool calls in two phases: first the <strong>intent classifier</strong> maps the transcribed utterance to a tool signature, then the <strong>streaming executor</strong> fans out the call while continuing to generate the spoken response.
                </p>
                <ToolCard name="read_file" status="done" duration={340} defaultOpen>
                  <ToolSection label="result">
                    <span style={{ color: "var(--pl-color-fg-muted)", fontSize: "0.8rem" }}>1 file read · 312 lines</span>
                  </ToolSection>
                </ToolCard>
                <CodeBlock
                  language="typescript"
                  code={`// router.ts — simplified
async function route(utterance: string, ctx: SessionCtx) {
  const intent = await classifier.infer(utterance, ctx.tools);
  if (!intent) return stream.passthrough(utterance);

  // Fan out: begin response stream + tool call concurrently
  return Promise.all([
    stream.speak(intent.preamble, ctx),
    executor.call(intent.tool, intent.args, ctx),
  ]);
}`}
                />
              </Message>

              <Message role="user" avatar={<UserAvatar />}>
                What happens if the tool call errors mid-stream?
              </Message>

              {loading ? (
                <Message role="assistant" avatar={<BotAvatar />} streaming>
                  <Reasoning streaming title="Thinking…">
                    {`Considering error recovery paths in the streaming executor...`}
                  </Reasoning>
                  <span>The executor handles mid-stream errors by </span><StreamingCursor />
                </Message>
              ) : (
                <Message role="assistant" avatar={<BotAvatar />}>
                  The executor catches the error and injects a fallback spoken segment — "I ran into a problem with that" — then signals the session to retry or escalate based on the error class.
                </Message>
              )}
          </Conversation>

          <div style={{ padding: "12px 16px", borderTop: "1px solid var(--pl-color-border)" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <Suggestion onClick={() => setInput("Show me the retry logic")}>Show retry logic</Suggestion>
              <Suggestion onClick={() => setInput("How does the fallback escalate?")}>Escalation path</Suggestion>
              <Suggestion onClick={() => setInput("What tool classes exist?")}>Tool classes</Suggestion>
            </div>
            <PromptInput
              value={input}
              onChange={setInput}
              onSubmit={submit}
              loading={loading}
              placeholder="Ask about ORBIS…"
            />
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Queue-while-working (mid-turn steering). While the assistant streams, the
 *  composer stays LIVE: Enter queues a steer (folds into the running turn) instead
 *  of being disabled, the send button stays "Send", and a distinct Stop control
 *  appears beside it. Queued steers render as dimmed `<Message queued>` bubbles
 *  with a ✕ to cancel before they're consumed; on Stop they settle into the
 *  thread. Drive it: Send a message (starts the turn) → type + Enter to queue →
 *  ✕ to cancel a steer → Stop to settle. */
export const Steering: Story = {
  parameters: { layout: "fullscreen" },
  render: () => {
    type Turn = { role: "user" | "assistant"; text: string };
    function Demo() {
      const [input, setInput] = useState("");
      const [busy, setBusy] = useState(false);
      const [queued, setQueued] = useState<{ id: string; text: string }[]>([]);
      const [thread, setThread] = useState<Turn[]>([
        { role: "user", text: "Draft the release notes for the v0.42 voice-kit bump." },
        { role: "assistant", text: "Here's a first pass, grouped by surface and led with the breaking change." },
      ]);
      const nextId = useRef(0);

      // Idle Send: append the message and start a streaming turn.
      const send = () => {
        if (!input.trim()) return;
        setThread((t) => [...t, { role: "user", text: input.trim() }]);
        setInput("");
        setBusy(true);
      };
      // Busy Send/Enter: queue a steer into the running turn.
      const queue = () => {
        if (!input.trim()) return;
        setQueued((q) => [...q, { id: `s${nextId.current++}`, text: input.trim() }]);
        setInput("");
      };
      const cancel = (id: string) => setQueued((q) => q.filter((x) => x.id !== id));
      // Stop: the turn ends — queued steers settle into the thread, then the reply.
      const stop = () => {
        setThread((t) => [
          ...t,
          ...queued.map((q) => ({ role: "user" as const, text: q.text })),
          { role: "assistant" as const, text: "Updated — folded in your steers and regrouped the notes." },
        ]);
        setQueued([]);
        setBusy(false);
      };

      return (
        <div style={{ display: "flex", flexDirection: "column", height: "100vh", maxWidth: 740, margin: "0 auto" }}>
          <Conversation style={{ flex: 1, minHeight: 0 }}>
            {thread.map((m, i) => (
              <Message key={i} role={m.role} avatar={m.role === "user" ? <UserAvatar /> : <BotAvatar />}>
                {m.text}
              </Message>
            ))}

            {busy && (
              <Message role="assistant" avatar={<BotAvatar />} streaming>
                <span>Pulling the changeset summaries and grouping by surface</span>
                <StreamingCursor />
              </Message>
            )}

            {/* Queued steers — pending until the running turn folds them in. */}
            {queued.map((q) => (
              <Message
                key={q.id}
                role="user"
                avatar={<UserAvatar />}
                queued
                queuedLabel="queued — folds in at the next step"
                onCancel={() => cancel(q.id)}
              >
                {q.text}
              </Message>
            ))}
          </Conversation>

          <div style={{ padding: "12px 16px", borderTop: "1px solid var(--pl-color-border)" }}>
            <PromptInput
              value={input}
              onChange={setInput}
              onSubmit={send}
              busy={busy}
              onQueue={queue}
              onStop={stop}
              placeholder={
                busy
                  ? "Steer the agent — Enter queues into the running turn"
                  : "Message the agent…"
              }
            />
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Auto-scroll + typing indicator: Conversation owns its scroll and stays pinned
 *  to the bottom as the reply streams (typing dots → token stream → done). Scroll
 *  up mid-stream and the jump-to-latest button appears. */
export const StreamingThread: Story = {
  render: () => {
    type Msg = { id: number; role: "user" | "assistant"; text: string; phase?: "typing" | "streaming" | "done" };
    function Demo() {
      const [msgs, setMsgs] = useState<Msg[]>([
        { id: 0, role: "assistant", text: "Ask me about the ORBIS pipeline — I'll stream the answer.", phase: "done" },
      ]);
      const nextId = useRef(1);
      const send = () => {
        const uid = nextId.current++;
        const aid = nextId.current++;
        setMsgs((m) => [
          ...m,
          { id: uid, role: "user", text: "Walk me through the streaming executor, step by step." },
          { id: aid, role: "assistant", text: "", phase: "typing" },
        ]);
        setTimeout(() => {
          const words =
            "The streaming executor fans out the tool call while the response keeps generating: it classifies intent, begins the spoken stream, calls the tool concurrently, then reconciles the result back into the stream — falling back gracefully if the tool errors mid-flight.".split(" ");
          let i = 0;
          setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, phase: "streaming" } : x)));
          const iv = setInterval(() => {
            i++;
            setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, text: words.slice(0, i).join(" ") } : x)));
            if (i >= words.length) {
              clearInterval(iv);
              setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, phase: "done" } : x)));
            }
          }, 90);
        }, 800);
      };
      return (
        <div style={{ display: "flex", flexDirection: "column", height: 420, maxWidth: 640, margin: "24px auto", border: "1px solid var(--pl-color-border)", borderRadius: "calc(var(--pl-radius) * 2)" }}>
          <Conversation style={{ flex: 1, minHeight: 0 }}>
            {msgs.map((m) => (
              <Message key={m.id} role={m.role} avatar={m.role === "assistant" ? <BotAvatar /> : <UserAvatar />} streaming={m.phase === "streaming"}>
                {m.phase === "typing" ? (
                  <TypingIndicator />
                ) : (
                  <span>
                    {m.text}
                    {m.phase === "streaming" && <StreamingCursor />}
                  </span>
                )}
              </Message>
            ))}
          </Conversation>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, borderTop: "1px solid var(--pl-color-border)" }}>
            <button type="button" onClick={send} className="pl-suggestion">Stream a reply ↵</button>
            <span style={{ fontSize: "0.78rem", color: "var(--pl-color-fg-muted)" }}>Scroll up mid-stream → jump-to-latest appears.</span>
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

// ── Individual components ────────────────────────────────────────────────────
export const Messages: Story = {
  render: () => (
    <div style={{ maxWidth: 560, padding: 16 }}>
      <Conversation>
        <Message role="system">Session started · model: claude-sonnet-4-6</Message>
        <Message role="user" avatar={<UserAvatar />}>What's the token budget for this context?</Message>
        <Message role="assistant" avatar={<BotAvatar />}>
          The context window is 200k tokens. You've used roughly 4,200 so far.
        </Message>
        <Message role="assistant" avatar={<BotAvatar />} streaming>
          Still thinking about the follow-up<StreamingCursor />
        </Message>
      </Conversation>
    </div>
  ),
};

/** Message hover toolbar — copy / regenerate / thumbs up / down. Plain actions (copy,
 *  regenerate) vs toggles (the feedback pair sets `active` → `aria-pressed`); the
 *  row pins visible once a rating is chosen. Hover the assistant message to reveal. */
export const MessageActionsRow: Story = {
  render: () => {
    function Demo() {
      const [vote, setVote] = useState<"up" | "down" | null>(null);
      const [copied, setCopied] = useState(false);
      const text = "The executor catches the error and injects a fallback spoken segment, then signals the session to retry or escalate based on the error class.";
      return (
        <div style={{ maxWidth: 560, padding: 24 }}>
          <Conversation autoScroll={false}>
            <Message role="assistant" avatar={<BotAvatar />}>
              {text}
              <MessageActions pinned={vote != null}>
                <MessageAction
                  label={copied ? "Copied" : "Copy"}
                  onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1200); }}
                  icon={copied ? (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8l3.5 3.5L13 5" /></svg>
                  ) : (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="5" width="8" height="9" rx="1.5" /><path d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v7A1.5 1.5 0 003.5 12H5" /></svg>
                  )}
                />
                <MessageAction
                  label="Regenerate"
                  onClick={() => {}}
                  icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8a5 5 0 11-1.5-3.5M13 2v3h-3" /></svg>}
                />
                <MessageAction
                  label="Good response"
                  active={vote === "up"}
                  onClick={() => setVote((v) => (v === "up" ? null : "up"))}
                  icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7l2.5-4.5A1.5 1.5 0 0111 4v2h2.5a1.5 1.5 0 011.5 1.8l-1 4A1.5 1.5 0 0112.5 13H6zM6 7H3v6h3" /></svg>}
                />
                <MessageAction
                  label="Bad response"
                  active={vote === "down"}
                  onClick={() => setVote((v) => (v === "down" ? null : "down"))}
                  icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M10 9L7.5 13.5A1.5 1.5 0 015 12v-2H2.5A1.5 1.5 0 011 8.2l1-4A1.5 1.5 0 013.5 3H10zM10 9h3V3h-3" /></svg>}
                />
              </MessageActions>
            </Message>
          </Conversation>
          <p style={{ fontSize: "0.78rem", color: "var(--pl-color-fg-muted)" }}>vote: {vote ?? "—"}</p>
        </div>
      );
    }
    return <Demo />;
  },
};

export const ReasoningBlock: Story = {
  render: () => (
    <div style={{ maxWidth: 560, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <Reasoning defaultOpen>
        {`The user wants to understand the routing logic. Let me think through the key components:
1. Intent classifier — maps utterance → tool signature
2. Streaming executor — runs tool + continues spoken response in parallel
3. Error recovery — fallback spoken segment + retry/escalate signal`}
      </Reasoning>
      <Reasoning streaming title="Thinking…">
        {`Analyzing the error recovery paths...`}
      </Reasoning>
    </div>
  ),
};

// `surface` tiers (#273). On a raised panel (a chat stream), the default inset
// reads as a recessed hole; `subtle`/`raised` lift it to a "thinking" surface.
export const ReasoningSurfaces: Story = {
  render: () => (
    <div
      style={{
        maxWidth: 560,
        margin: 16,
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        background: "var(--pl-color-bg-raised)",
        border: "1px solid var(--pl-color-border)",
        borderRadius: 8,
      }}
    >
      <Reasoning defaultOpen title='surface="inset" (default — reads as a hole here)'>
        {`Inset is the darkest surface — correct on the page ground, sunken below a raised panel.`}
      </Reasoning>
      <Reasoning defaultOpen surface="subtle" title='surface="subtle"'>
        {`Subtle sits just above the panel — a quiet "thinking" surface inline in a chat stream.`}
      </Reasoning>
      <Reasoning defaultOpen surface="raised" title='surface="raised"'>
        {`Raised matches the panel; the border alone separates it.`}
      </Reasoning>
    </div>
  ),
};

export const CodeBlocks: Story = {
  render: () => (
    <div style={{ maxWidth: 600, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <CodeBlock language="typescript" code={`const result = await executor.call(tool, args, ctx);`} />
      <CodeBlock
        language="bash"
        code={`pnpm --filter @protolabsai/ui storybook`}
      />
      <CodeBlock
        language="json"
        code={`{\n  "tool": "voice_context",\n  "surface": "discord-announcement"\n}`}
      />
    </div>
  ),
};

export const ToolCalls: Story = {
  render: () => (
    <div style={{ maxWidth: 560, padding: 16 }}>
      <ToolCard name="mcp__studio_brand__voice_context" status="running" />
      <ToolCard name="read_file" status="done" duration={340} defaultOpen>
        <ToolSection label="input" copyText="apps/orbis/src/router.ts">
          <code style={{ fontSize: "0.78rem", color: "var(--pl-color-fg-muted)" }}>apps/orbis/src/router.ts</code>
        </ToolSection>
        <ToolSection label="result">
          <span style={{ fontSize: "0.82rem", color: "var(--pl-color-fg-muted)" }}>312 lines</span>
        </ToolSection>
      </ToolCard>
      <ToolCard name="bash" status="error" duration={1820} defaultOpen>
        <ToolSection label="command" copyText="pnpm typecheck">
          <code style={{ fontSize: "0.78rem", color: "var(--pl-color-fg-muted)" }}>pnpm typecheck</code>
        </ToolSection>
        <ToolSection label="stderr">
          <span style={{ fontSize: "0.82rem", color: "var(--pl-color-status-error)" }}>
            TSError: Type 'string' is not assignable to type 'number'.
          </span>
        </ToolSection>
      </ToolCard>
    </div>
  ),
};

export const PromptInputVariants: Story = {
  render: () => {
    function Demo() {
      const [v, setV] = useState("");
      const [loading, setLoading] = useState(false);
      return (
        <div style={{ maxWidth: 560, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
          <PromptInput value={v} onChange={setV} onSubmit={() => { setLoading(true); setTimeout(() => setLoading(false), 2000); }} loading={loading} placeholder="Ask anything…" />
          <PromptInput value="" onChange={() => {}} onSubmit={() => {}} disabled placeholder="Disabled state" />
        </div>
      );
    }
    return <Demo />;
  },
};

/** Composer with attachment chips, a built-in attach button, and a model picker
 *  in the `actions` slot. Chips get a remove ✕ because `onRemoveAttachment` is set. */
export const ComposerWithAttachments: Story = {
  render: () => {
    function Demo() {
      const [v, setV] = useState("Summarize these against the spec");
      const [files, setFiles] = useState([
        { id: "1", name: "design-spec.pdf", kind: "file" as const, size: "84 KB" },
        { id: "2", name: "wireframe.png", kind: "image" as const, size: "1.2 MB" },
      ]);
      return (
        <div style={{ maxWidth: 560, padding: 24 }}>
          <PromptInput
            value={v}
            onChange={setV}
            onSubmit={() => {}}
            placeholder="Ask about the attached files…"
            attachments={files}
            onRemoveAttachment={(id) => setFiles((f) => f.filter((x) => x.id !== id))}
            onAttach={() => setFiles((f) => [...f, { id: String(f.length + 1), name: `note-${f.length + 1}.txt`, kind: "file" as const, size: "2 KB" }])}
            actions={
              <select
                aria-label="Model"
                defaultValue="opus"
                style={{ font: "inherit", fontSize: "0.8rem", color: "var(--pl-color-fg-muted)", background: "none", border: "none", cursor: "pointer" }}
              >
                <option value="opus">claude-opus-4-8</option>
                <option value="sonnet">claude-sonnet-4-6</option>
              </select>
            }
          />
        </div>
      );
    }
    return <Demo />;
  },
};

/** Numbered element "picks" in the composer's attachment row. Exact picks open
 *  (`onOpenAttachment`); an approximate pick carries `tone="info"` + "approx"; an
 *  unknown-source pick is `tone="warning"` + "source unknown" and `inert` (only its
 *  ✕ is interactive). Delete/Backspace on a focused chip control removes it; focus
 *  moves to the next ✕, else the previous ✕, else the field. */
export const NumberedAttachments: Story = {
  name: "Numbered attachments",
  render: () => {
    function Demo() {
      const [v, setV] = useState("Make these match the spec");
      const [opened, setOpened] = useState<string | null>(null);
      const [picks, setPicks] = useState<PromptAttachment[]>([
        { id: "p1", number: 1, name: "Button", meta: "Hero.tsx:42", label: "Pick 1, Button, Hero.tsx line 42. Opens in Code." },
        { id: "p2", number: 2, name: "Heading", meta: "Hero.tsx:~9", tone: "info", status: "approx", label: "Pick 2, Heading, approximately Hero.tsx line 9. Opens in Code." },
        { id: "p3", number: 3, name: "div", tone: "warning", status: "source unknown", inert: true, label: "Pick 3, div, source unknown." },
      ]);
      return (
        <div style={{ maxWidth: 560, padding: 24, display: "grid", gap: 12 }}>
          <PromptInput
            value={v}
            onChange={setV}
            onSubmit={() => {}}
            placeholder="Describe the change…"
            attachments={picks}
            onRemoveAttachment={(id) => setPicks((p) => p.filter((x) => x.id !== id))}
            onOpenAttachment={setOpened}
          />
          <div style={{ fontSize: "0.8rem", color: "var(--pl-color-fg-muted)" }}>
            {opened ? `Opened ${opened} in Code` : "Click an exact or approximate pick to open it."}
          </div>
        </div>
      );
    }
    return <Demo />;
  },
};

export const ComposerWithCommandMenu: Story = {
  render: () => {
    function Demo() {
      const [v, setV] = useState("");
      const [sel, setSel] = useState(0);
      const cmds = ["/clear", "/model", "/retry", "/help"];
      const q = v.startsWith("/") ? v.slice(1).toLowerCase() : null;
      const matches = q !== null ? cmds.filter((c) => c.slice(1).startsWith(q)) : [];
      const open = matches.length > 0;
      return (
        <div style={{ maxWidth: 560, padding: 24 }}>
          <PromptInput
            value={v}
            onChange={(nv) => { setV(nv); setSel(0); }}
            onSubmit={() => setV("")}
            placeholder="Type / for commands…"
            // Host drives the menu off the field — preventDefault takes the key.
            onKeyDown={(e) => {
              if (!open) return;
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => (s + 1) % matches.length); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => (s - 1 + matches.length) % matches.length); }
              else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); setV(matches[sel] + " "); }
            }}
            overlay={open ? (
              <div style={{
                position: "absolute", bottom: "calc(100% + 6px)", left: 0, right: 0,
                background: "var(--pl-color-bg-raised)", border: "1px solid var(--pl-color-border)",
                borderRadius: "var(--pl-radius)", padding: 4, boxShadow: "var(--pl-shadow-popover)",
              }}>
                {matches.map((c, i) => (
                  <div key={c} style={{
                    padding: "4px 8px", borderRadius: 4, fontSize: "0.85rem", cursor: "pointer",
                    background: i === sel ? "var(--pl-color-bg-inset)" : "transparent",
                  }}>{c}</div>
                ))}
              </div>
            ) : null}
          />
        </div>
      );
    }
    return <Demo />;
  },
};

export const Suggestions: Story = {
  render: () => (
    <div style={{ padding: 24, display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Suggestion
        icon={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 2"/></svg>}
      >
        Explain this
      </Suggestion>
      <Suggestion>Summarize the diff</Suggestion>
      <Suggestion>Write a test</Suggestion>
      <Suggestion disabled>Restricted action</Suggestion>
    </div>
  ),
};

// ── Message origin ("from ‹source›") ──────────────────────────────────────────
// A small sparkle to mark a message a frame originated (mirrors protoAgent's chip).
const SparkIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" width="12" height="12" aria-hidden>
    <path d="M8 2.5l1.1 3.4L12.5 7l-3.4 1.1L8 11.5 6.9 8.1 3.5 7l3.4-1.1zM12.5 11l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z" />
  </svg>
);

/** `origin` — a "from ‹source›" provenance line above a message sent on the user's
 *  behalf (ADR 0118 D4, #575): a frame proposed it, the user confirmed it, and this
 *  says who originated it. It is its OWN block line above the content, never inline,
 *  so it can't run into the message text. Reads in dark and light (toolbar toggle). */
export const UserMessageWithOrigin: Story = {
  render: () => (
    <div style={{ maxWidth: 560, padding: 16 }}>
      <Conversation autoScroll={false}>
        <Message role="user" avatar={<UserAvatar />} origin={{ label: "from Bill Splitter", icon: <SparkIcon /> }}>
          Split $120 four ways and send everyone their share.
        </Message>
        <Message role="assistant" avatar={<BotAvatar />}>
          Done — each person owes $30. I've drafted the requests.
        </Message>
      </Conversation>
    </div>
  ),
};

/** With `origin.onClick` the line becomes a `<button>` — e.g. "jump to the frame
 *  that proposed this". It reads as the same quiet label until hover/focus. */
export const OriginClickable: Story = {
  render: () => {
    function Demo() {
      const [jumps, setJumps] = useState(0);
      return (
        <div style={{ maxWidth: 560, padding: 16 }}>
          <Conversation autoScroll={false}>
            <Message
              role="user"
              avatar={<UserAvatar />}
              origin={{ label: "from Budget Planner", icon: <SparkIcon />, onClick: () => setJumps((n) => n + 1) }}
            >
              Add a line item for Q3 travel at $4,200.
            </Message>
          </Conversation>
          <p style={{ fontSize: "0.78rem", color: "var(--pl-color-fg-muted)" }}>jumped to source: {jumps}×</p>
        </div>
      );
    }
    return <Demo />;
  },
};

/** A long origin label wraps on its own block line (the layout is `display:flex`,
 *  never inline-flex) — it never runs into the message text or forces a sideways
 *  scroll. Narrow frame to force the wrap. */
export const OriginLongLabel: Story = {
  render: () => (
    <div style={{ maxWidth: 420, padding: 16 }}>
      <Conversation autoScroll={false}>
        <Message
          role="user"
          avatar={<UserAvatar />}
          origin={{
            label: "from Quarterly Revenue Reconciliation & Forecast Planner (shared workspace)",
            icon: <SparkIcon />,
          }}
        >
          Looks right — go ahead and post it to the thread.
        </Message>
      </Conversation>
    </div>
  ),
};
