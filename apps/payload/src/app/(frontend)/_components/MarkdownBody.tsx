"use client";

import { Markdown } from "@protolabsai/ui/markdown";

/**
 * Render a Markdown body through the DS renderer — Shiki code highlighting,
 * copy buttons, GFM. Client component (streamdown is interactive). Pages fall
 * back to Lexical `<RichText>` when a post carries no Markdown source.
 *
 * The DS Markdown wraps itself in `.pl-markdown`; that CSS ships in
 * @protolabsai/ui/styles.css, already imported in the frontend layout.
 */
export function MarkdownBody({ children }: { children: string }) {
  return <Markdown>{children}</Markdown>;
}
