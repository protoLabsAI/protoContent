/**
 * SlashCommands — type `/` for a command palette of voice-aware AI actions.
 *
 * Uses @tiptap/suggestion to detect the `/` trigger. Each command dispatches a
 * `slash-command-ai` window event; the Editor listens, gathers context, calls
 * `/api/ai/generate`, and inserts the result. Adapted from protoMaker's notes
 * extension — formatting commands are dropped because the cockpit's draft body
 * round-trips as plaintext (rich marks wouldn't survive the save).
 */

import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import Suggestion, { type SuggestionOptions } from "@tiptap/suggestion";

export interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  command: (editor: Editor) => void;
}

/** Fire the event the Editor listens for; it runs /api/ai/generate. */
function aiCommand(commandId: string): (editor: Editor) => void {
  return (editor: Editor) => {
    window.dispatchEvent(new CustomEvent("slash-command-ai", { detail: { command: commandId, editor } }));
  };
}

export const SLASH_COMMAND_ITEMS: SlashCommandItem[] = [
  { id: "continue", label: "Continue writing", description: "Pick up from where you left off", command: aiCommand("continue") },
  { id: "expand", label: "Expand", description: "Add a concrete detail or example", command: aiCommand("expand") },
  { id: "summarize", label: "Summarize", description: "Tighten the draft so far into a summary", command: aiCommand("summarize") },
  { id: "sharpen", label: "Sharpen", description: "Specific over abstract, verbs over adjectives", command: aiCommand("sharpen") },
  { id: "fix-grammar", label: "Fix grammar", description: "Fix grammar and spelling", command: aiCommand("fix-grammar") },
];

export type SlashSuggestionOptions = Omit<SuggestionOptions<SlashCommandItem>, "editor">;

export const SlashCommands = Extension.create<{ suggestion: Partial<SlashSuggestionOptions> }>({
  name: "slashCommands",

  addOptions() {
    return {
      suggestion: {
        char: "/",
        startOfLine: false,
        items: ({ query }: { query: string }) => {
          const q = query.toLowerCase();
          return SLASH_COMMAND_ITEMS.filter(
            (i) => i.label.toLowerCase().includes(q) || i.description.toLowerCase().includes(q) || i.id.includes(q),
          ).slice(0, 10);
        },
        command: ({ editor, range, props }: { editor: Editor; range: { from: number; to: number }; props: SlashCommandItem }) => {
          editor.chain().focus().deleteRange(range).run();
          props.command(editor);
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [Suggestion({ editor: this.editor, ...this.options.suggestion } as SuggestionOptions<SlashCommandItem>)];
  },
});
