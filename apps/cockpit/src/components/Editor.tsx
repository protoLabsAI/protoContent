/**
 * Editor — the draft body as a TipTap editor with the notes bubble menu.
 *
 * The marquee interaction (the one Josh asked for): highlight a chunk of text,
 * prompt an agent, and the rewrite lands *in place* — not a ⌘K modal. The
 * transport is Payload's voice-grounded `POST /api/ai/rewrite` (see lib.ts).
 *
 * Body round-trips as plaintext: the draft's Lexical body is flattened to
 * paragraphs on the way in (textToHtml) and rebuilt as Lexical on save
 * (textToLexical), matching the Payload-side draft pipeline. Rich formatting is
 * a later pass — drafts are prose.
 */

import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { BubbleMenu, type Editor as TiptapEditor, EditorContent, ReactRenderer, useEditor } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import tippy, { type Instance as TippyInstance } from "tippy.js";

import { aiComplete, aiGenerate, aiRewrite, textToHtml } from "../lib";
import { GhostText } from "./extensions/ghost-text";
import { SlashCommands } from "./extensions/slash-commands";
import { SlashCommandList, type SlashCommandListRef } from "./SlashCommandList";

/** The `/` palette: a Tippy popup rendering the React command list. */
const slashCommands = SlashCommands.configure({
  suggestion: {
    render: () => {
      let component: ReactRenderer<SlashCommandListRef> | null = null;
      let popup: TippyInstance[] | null = null;
      return {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onStart: (props: any) => {
          component = new ReactRenderer(SlashCommandList, { props, editor: props.editor });
          if (!props.clientRect) return;
          popup = tippy("body", {
            getReferenceClientRect: props.clientRect,
            appendTo: () => document.body,
            content: component.element,
            showOnCreate: true,
            interactive: true,
            trigger: "manual",
            placement: "bottom-start",
            maxWidth: 320,
          });
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onUpdate: (props: any) => {
          component?.updateProps(props);
          if (props.clientRect && popup?.[0]) popup[0].setProps({ getReferenceClientRect: props.clientRect });
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onKeyDown: (props: any) => {
          if (props.event.key === "Escape") {
            popup?.[0]?.hide();
            return true;
          }
          return component?.ref?.onKeyDown(props) ?? false;
        },
        onExit: () => {
          popup?.[0]?.destroy();
          component?.destroy();
        },
      };
    },
  },
});

/** Quick voice-aware rewrites; the custom prompt covers everything else. */
const PRESETS: { label: string; instruction: string }[] = [
  { label: "Sharpen", instruction: "Sharpen this — specific over abstract, verbs over adjectives. Keep the meaning." },
  { label: "Tighten", instruction: "Make this shorter and tighter without losing substance." },
  { label: "On-voice", instruction: "Rewrite this in the protoLabs.studio voice. Mechanics over feelings; no techbro register." },
  { label: "Expand", instruction: "Expand this with one more concrete detail or example." },
];

function BubbleAI({ editor, surface }: { editor: TiptapEditor; surface?: string }) {
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = async (instruction: string) => {
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, " ").trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      const out = await aiRewrite(text, instruction, surface);
      if (out) editor.chain().focus().insertContentAt({ from, to }, out).run();
      setPrompt("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{ placement: "bottom-start", maxWidth: 420, duration: [120, 80] }}
      shouldShow={({ state }) => busy || (!state.selection.empty && state.selection.content().size > 0)}
    >
      <div className="bubble">
        <div className="bubble-row">
          {PRESETS.map((p) => (
            <button key={p.label} className="bubble-btn" disabled={busy} title={p.instruction} onClick={() => void run(p.instruction)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="bubble-row bubble-prompt">
          <input
            className="pl-field__input"
            value={prompt}
            disabled={busy}
            placeholder={busy ? "rewriting…" : "tell the agent how to change it…"}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && prompt.trim()) {
                e.preventDefault();
                void run(prompt.trim());
              }
            }}
          />
          <button className="bubble-btn bubble-send" disabled={busy || !prompt.trim()} onClick={() => void run(prompt.trim())}>
            {busy ? "…" : "↵"}
          </button>
        </div>
        {error ? <div className="bubble-err">{error}</div> : null}
      </div>
    </BubbleMenu>
  );
}

export function Editor({
  initialText,
  surface,
  locked = false,
  onChange,
}: {
  initialText: string;
  surface?: string;
  /** Pipeline lock (draft promoted to cuts) → frozen: no AI rewrite, no edits. */
  locked?: boolean;
  onChange: (text: string) => void;
}) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Voice-tuned inline autocomplete; the surface is baked into the closure.
  const ghost = useMemo(
    () => GhostText.configure({ fetchCompletion: (context, currentLine) => aiComplete(context, currentLine, surface) }),
    [surface],
  );

  const editor = useEditor(
    {
      extensions: [StarterKit, Placeholder.configure({ placeholder: "Write the draft, or type / for commands…" }), ghost, slashCommands],
      content: textToHtml(initialText),
      editable: !locked,
      editorProps: { attributes: { class: "prose-input" } },
      onUpdate: ({ editor: e }) => onChangeRef.current(e.getText({ blockSeparator: "\n\n" })),
    },
    [ghost],
  );

  // Keep editability in sync with the pipeline lock.
  useEffect(() => {
    editor?.setEditable(!locked);
  }, [editor, locked]);

  // Slash-command AI generation: gather the preceding context, call /api/ai/generate,
  // insert the result at the cursor. The extension fires a window event per pick.
  useEffect(() => {
    const handler = async (e: Event) => {
      const { command, editor: ed } = (e as CustomEvent).detail as { command: string; editor: TiptapEditor };
      if (!ed) return;
      const pos = ed.state.selection.head;
      const context = ed.state.doc.textBetween(Math.max(0, pos - 3000), pos, "\n", "");
      try {
        const out = await aiGenerate(command, context, surface);
        if (out) ed.chain().focus().insertContent(out).run();
      } catch {
        /* generate failed — leave the text as-is */
      }
    };
    window.addEventListener("slash-command-ai", handler);
    return () => window.removeEventListener("slash-command-ai", handler);
  }, [surface]);

  // Reseed when the active draft changes out from under the editor (switching chains).
  const seeded = useRef(initialText);
  useEffect(() => {
    if (editor && initialText !== seeded.current) {
      seeded.current = initialText;
      editor.commands.setContent(textToHtml(initialText), false);
    }
  }, [editor, initialText]);

  if (!editor) return null;
  return (
    <div className={locked ? "editor editor--locked" : "editor"}>
      {locked ? <div className="editor-lock">🔒 Locked — the draft is promoted to cuts. Unlock upstream to edit.</div> : null}
      <EditorContent editor={editor} />
      {locked ? null : <BubbleAI editor={editor} surface={surface} />}
    </div>
  );
}
