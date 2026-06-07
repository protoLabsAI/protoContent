/**
 * GhostText — Copilot-style inline autocomplete for TipTap.
 *
 * Renders a phantom gray completion at the cursor via a ProseMirror widget
 * decoration. Tab accepts, Escape dismisses. Debounced; only fires at the end
 * of a non-empty line once the doc has enough content. Predictions come from
 * the voice-tuned `/api/ai/complete` (the `fetchCompletion` closure wires the
 * surface in). Ported from protoMaker's notes-view extension.
 */

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const GHOST_TEXT_KEY = new PluginKey("ghostText");
const DEBOUNCE_MS = 500;

interface GhostTextState {
  decorations: DecorationSet;
  suggestion: string | null;
}

export interface GhostTextOptions {
  /** Fetch a completion for the preceding context + current line. "" = none. */
  fetchCompletion: (context: string, currentLine: string) => Promise<string>;
  /** Minimum total doc chars before autocomplete activates (default 100). */
  minDocLength?: number;
}

export const GhostText = Extension.create<GhostTextOptions>({
  name: "ghostText",

  addOptions() {
    return { fetchCompletion: async () => "", minDocLength: 100 };
  },

  addProseMirrorPlugins() {
    const { fetchCompletion, minDocLength = 100 } = this.options;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    return [
      new Plugin<GhostTextState>({
        key: GHOST_TEXT_KEY,
        state: {
          init(): GhostTextState {
            return { decorations: DecorationSet.empty, suggestion: null };
          },
          apply(tr, prev): GhostTextState {
            const meta = tr.getMeta(GHOST_TEXT_KEY);
            if (meta?.clear) return { decorations: DecorationSet.empty, suggestion: null };
            if (meta?.suggestion && typeof meta.position === "number") {
              const widget = Decoration.widget(
                meta.position,
                () => {
                  const span = document.createElement("span");
                  span.className = "ghost-text-suggestion";
                  span.textContent = meta.suggestion;
                  return span;
                },
                { side: 1 },
              );
              return { decorations: DecorationSet.create(tr.doc, [widget]), suggestion: meta.suggestion };
            }
            if (tr.docChanged) return { decorations: DecorationSet.empty, suggestion: null };
            return { ...prev, decorations: prev.decorations.map(tr.mapping, tr.doc) };
          },
        },
        props: {
          decorations(state) {
            return GHOST_TEXT_KEY.getState(state)?.decorations ?? DecorationSet.empty;
          },
        },
        view(editorView) {
          function schedule() {
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
              const { selection, doc } = editorView.state;
              if (!selection.empty) return;
              const pos = selection.head;
              const $pos = doc.resolve(pos);
              const blockStart = $pos.start();
              const currentLine = doc.textBetween(blockStart, pos, "", "");
              if (!currentLine.trim()) return;
              if (doc.textContent.length < minDocLength) return;
              const context = doc.textBetween(Math.max(0, blockStart - 2000), blockStart, "\n", "");
              const suggestion = await fetchCompletion(context, currentLine);
              // Bail if the cursor moved while we were fetching.
              if (editorView.state.selection.head !== pos) return;
              if (!suggestion.trim()) return;
              editorView.dispatch(
                editorView.state.tr.setMeta(GHOST_TEXT_KEY, { suggestion: suggestion.trim(), position: editorView.state.selection.head }),
              );
            }, DEBOUNCE_MS);
          }
          return {
            update(view, prevState) {
              if (view.state.doc.eq(prevState.doc)) return;
              schedule();
            },
            destroy() {
              if (debounceTimer) clearTimeout(debounceTimer);
            },
          };
        },
      }),
    ];
  },

  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        const s = GHOST_TEXT_KEY.getState(editor.state) as GhostTextState | undefined;
        if (s?.suggestion) {
          editor.commands.insertContent(s.suggestion);
          editor.view.dispatch(editor.state.tr.setMeta(GHOST_TEXT_KEY, { clear: true }));
          return true;
        }
        return false;
      },
      Escape: ({ editor }) => {
        const s = GHOST_TEXT_KEY.getState(editor.state) as GhostTextState | undefined;
        if (s?.suggestion) {
          editor.view.dispatch(editor.state.tr.setMeta(GHOST_TEXT_KEY, { clear: true }));
          return true;
        }
        return false;
      },
    };
  },
});
