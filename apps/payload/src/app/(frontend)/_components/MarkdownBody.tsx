import rehypeShiki from "@shikijs/rehype";
import rehypeExternalLinks from "rehype-external-links";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

/**
 * Render a Markdown body to brand-styled HTML, server-side.
 *
 * Self-contained pipeline — no Tailwind, no client JS: remark (GFM) → rehype →
 * Shiki syntax highlighting (inline-styled tokens) → HTML, wrapped in the
 * brand `.pl-prose` typography (the same look the blog rendered through
 * <Prose>). We render Markdown instead of Lexical because the markdown→lexical
 * path drops fenced code blocks; this gives real highlighted code on a site
 * that has no Tailwind to feed the DS chat renderer.
 *
 * `github-dark` gives always-dark code wells (readable under either page
 * theme), matching the DS choice. Content is operator-authored (seeds/admin)
 * and trusted: remark-rehype drops raw HTML (no rehype-raw), so text and links
 * are escaped and there's no injection surface.
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeExternalLinks, { target: "_blank", rel: ["noopener", "noreferrer"] })
  .use(rehypeShiki, {
    theme: "github-dark",
    langs: [
      "ts", "tsx", "js", "jsx", "json", "bash", "sh", "shell", "css", "html",
      "md", "python", "rust", "go", "sql", "yaml", "toml", "diff", "graphql",
    ],
    fallbackLanguage: "text",
  })
  .use(rehypeStringify);

export async function MarkdownBody({ children }: { children: string }) {
  const html = String(await processor.process(children));
  return <div className="pl-prose" dangerouslySetInnerHTML={{ __html: html }} />;
}
