import { convertMarkdownToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import type { Payload } from "payload";

/**
 * Author long-form bodies in Markdown; convert to the Lexical editor state that
 * Payload stores. Keeps the DB on Lexical (admin editor, RichText renderer, and
 * the markdown renderer all keep working) while letting seeds and intake write
 * plain Markdown instead of hand-built node trees.
 *
 * Markdown links can't carry a target, so convertMarkdownToLexical sets
 * newTab=false. We flip external (http/https) links to open in a new tab,
 * matching how we'd hand-author them.
 */
export async function markdownToLexical(payload: Payload, markdown: string) {
  const editorConfig = await editorConfigFactory.default({ config: payload.config });
  const state = convertMarkdownToLexical({ editorConfig, markdown });
  externalLinksToNewTab(state.root);
  return state;
}

function externalLinksToNewTab(node: unknown): void {
  if (!node || typeof node !== "object") return;
  const n = node as Record<string, unknown>;
  const fields = n.fields as Record<string, unknown> | undefined;
  if (
    n.type === "link" &&
    fields?.linkType === "custom" &&
    typeof fields.url === "string" &&
    /^https?:\/\//.test(fields.url)
  ) {
    fields.newTab = true;
  }
  if (Array.isArray(n.children)) n.children.forEach(externalLinksToNewTab);
}
