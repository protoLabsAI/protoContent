import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { CodeBlockCopyButton } from "streamdown";

/** Whether `<Markdown>` renders the quote copy button, wired from its `controls`
 *  prop. Flows via context (not an inline closure in `components`) so
 *  `MarkdownBlockquote` stays a stable component reference — an inline closure would
 *  be a new component type every render and remount every blockquote on each
 *  streaming tick. Mirrors `ImageControlsContext`. Default `true` (copy on). */
export const BlockquoteCopyContext = createContext<boolean>(true);

/** True inside a blockquote already nested in another. Only the **outermost** quote
 *  renders the copy button (and copies the whole thing, nested text included); inner
 *  quotes render none. Default `false` — a top-level quote is not nested. */
export const BlockquoteDepthContext = createContext<boolean>(false);

type HastNode = {
  type?: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
};

// Leaf blocks hold inline content (no nested blocks); containers below join them.
const LEAF_BLOCKS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "pre"]);
const LIST_TAGS = new Set(["ul", "ol"]);

/** Concatenate an inline subtree's text — drops formatting (strong/em/links become
 *  their text); `<br>` → "\n". */
function inlineText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  if (node.type === "element" && node.tagName === "br") return "\n";
  return (node.children ?? []).map(inlineText).join("");
}

/** A list item: inline when tight, block-wrapped when loose — handle both. */
function itemText(node: HastNode): string {
  const kids = node.children ?? [];
  const hasBlock = kids.some(
    (c) =>
      c.type === "element" &&
      (LEAF_BLOCKS.has(c.tagName ?? "") || LIST_TAGS.has(c.tagName ?? "") || c.tagName === "blockquote"),
  );
  return hasBlock ? joinBlocks(kids) : inlineText(node);
}

/** Join a container's block-level children: blocks with "\n\n", list items with
 *  "\n". Whitespace-only text nodes between blocks (the markdown line breaks) are
 *  dropped. Never emits a `>` — the quote markers are consumed by the parser and
 *  never reach the hast text nodes. */
function joinBlocks(children: HastNode[]): string {
  const segments: string[] = [];
  for (const child of children) {
    if (child.type === "text") {
      if ((child.value ?? "").trim()) segments.push(child.value ?? "");
      continue;
    }
    if (child.type !== "element") continue;
    const text = blockText(child);
    if (text.length > 0) segments.push(text);
  }
  return segments.join("\n\n");
}

/** Plain text for one block-level node. Leaf blocks (p, headings, pre) collapse to
 *  their inline run; lists join their items with "\n"; containers (blockquote, list
 *  root) join their block children with "\n\n". */
function blockText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  const tag = node.type === "element" ? node.tagName : undefined;
  if (tag === "br") return "\n";
  if (tag && LEAF_BLOCKS.has(tag)) return inlineText(node);
  if (tag && LIST_TAGS.has(tag)) {
    return (node.children ?? [])
      .filter((c) => c.type === "element" && c.tagName === "li")
      .map(itemText)
      .filter((t) => t.length > 0)
      .join("\n");
  }
  if (tag === "li") return itemText(node);
  // blockquote / root / unknown container: recurse over its block children.
  return joinBlocks(node.children ?? []);
}

type MarkdownBlockquoteProps = ComponentProps<"blockquote"> & {
  /** hast node injected by streamdown/react-markdown — stripped, never a DOM prop. */
  node?: unknown;
};

/**
 * The markdown kit's blockquote renderer, wired into streamdown via
 * `components={{ blockquote }}` by `<Markdown>` (a consumer `components.blockquote`
 * still wins). Keeps streamdown's stable `data-streamdown="blockquote"` hook so the
 * existing markdown.css rule keeps matching, and adds a copy button that lifts the
 * quote out as plain text.
 *
 * The button reuses streamdown's `CodeBlockCopyButton` (same CopyIcon → CheckIcon
 * confirmation, 2s reset, `data-streamdown="code-block-copy-button"` hook). It's
 * gated by `BlockquoteCopyContext` (the `controls` prop) and rendered only on the
 * **outermost** quote (`BlockquoteDepthContext`) — a nested quote shows none, and the
 * outer one copies everything including the nested text.
 *
 * Plain text comes from the hast `node`: text nodes concatenated (dropping inline
 * formatting), `<br>` → "\n", block children joined with blank lines. If the node is
 * ever missing it falls back to the rendered DOM text (excluding the actions).
 */
export function MarkdownBlockquote({ node, className, children, ...rest }: MarkdownBlockquoteProps) {
  const copyEnabled = useContext(BlockquoteCopyContext);
  const nested = useContext(BlockquoteDepthContext);
  const ref = useRef<HTMLQuoteElement>(null);
  const [domText, setDomText] = useState("");

  const hastText = useMemo(() => {
    const n = node as HastNode | undefined;
    return n ? blockText(n).trim() : null;
  }, [node]);

  // No hast node (defensive — streamdown always supplies one): recover the copy text
  // from the rendered DOM, excluding the actions cluster, once mounted.
  useEffect(() => {
    if (hastText != null) return;
    const el = ref.current;
    if (!el) return;
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".pl-md-quote-actions").forEach((a) => a.remove());
    const text = (clone.textContent ?? "").trim();
    setDomText((prev) => (prev === text ? prev : text));
  });

  const plainText = hastText ?? domText;
  const showButton = copyEnabled && !nested;

  return (
    <blockquote {...rest} ref={ref} data-streamdown="blockquote" className={className}>
      {/* Mark descendants as nested so an inner quote renders no button of its own. */}
      <BlockquoteDepthContext.Provider value={true}>{children}</BlockquoteDepthContext.Provider>
      {showButton && (
        <div className="pl-md-quote-actions">
          <CodeBlockCopyButton code={plainText} title="Copy quote" aria-label="Copy quote" />
        </div>
      )}
    </blockquote>
  );
}
