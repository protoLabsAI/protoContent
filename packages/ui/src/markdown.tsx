import type { ComponentProps } from "react";
import { Streamdown } from "streamdown";
import type { ControlsConfig, IconMap, ThemeInput } from "streamdown";
import { cx } from "./internal";

// Surface streamdown's config types so consumers configure `Markdown` without
// reaching into the peer dep directly (and so the `./ai` re-export carries them).
export type { ControlsConfig, IconMap, ThemeInput };

/** Default Shiki theme pair `[light, dark]`. The DS renders the *dark* palette in
 *  both themes (see markdown.css) — code wells stay a dark surface, a deliberate,
 *  common choice — so in practice the dark half of this pair is what shows. Pass
 *  your own `shikiTheme` (and add a light-mode rule) to opt into light code wells. */
const DEFAULT_SHIKI_THEME: [ThemeInput, ThemeInput] = ["github-light", "github-dark"];

export type MarkdownProps = Omit<ComponentProps<typeof Streamdown>, "children"> & {
  /** Markdown source. Pass the *growing* string while streaming — incomplete
   *  tokens are hardened (`parseIncompleteMarkdown`, streamdown's default) so a
   *  half-written code fence / table / link doesn't flash broken mid-stream. */
  children: string;
};

/**
 * Brand-styled streaming-markdown renderer for AI output — the on-brand renderer
 * for assistant message bodies (chat, the playground, Discord). Wraps
 * [`streamdown`](https://github.com/vercel/streamdown): streaming-hardened markdown
 * with Shiki code highlighting, Mermaid diagrams, KaTeX math, and GFM (tables, task
 * lists, footnotes, strikethrough). XSS-safe (no raw HTML; sanitized + hardened).
 *
 * Everything — typography **and** streamdown's interactive chrome (code copy /
 * download, table action bar, mermaid actions) — is themed to `--pl-*` via
 * `markdown.css`, so you drop hand-rolled `.markdown` CSS and direct streamdown use.
 *
 * **Setup** (once, at the app root, in this order):
 * ```ts
 * import "@protolabsai/design/css";       // --pl-* tokens + base
 * import "@protolabsai/ui/styles.css";    // component styles (incl. .pl-markdown)
 * ```
 *
 * **`streamdown` is an optional peer** — install it where you use this:
 * `npm i streamdown` (brings Shiki + Mermaid + KaTeX; the heaviest dep in the tree).
 *
 * **Opt-in extras** (kept out of the bundle/`styles.css` so non-markdown consumers
 * don't pay for them):
 * - **Math** — `import "katex/dist/katex.min.css"` for KaTeX glyphs.
 * - **Streaming token fade** — `import "streamdown/styles.css"` for the per-token
 *   fade-in keyframes.
 *
 * **Code-split it** (the engine is large — keep it out of your initial chunk):
 * ```tsx
 * const Markdown = lazy(() =>
 *   import("@protolabsai/ui/markdown").then((m) => ({ default: m.Markdown })));
 * // render inside <Suspense fallback={<div className="pl-markdown">{text}</div>}>
 * ```
 *
 * **Chat surfaces** can trim chrome a bubble doesn't need — e.g. drop the table
 * download + fullscreen controls while keeping copy:
 * ```tsx
 * <Markdown controls={{ table: { download: false }, code: true }}>{text}</Markdown>
 * ```
 *
 * All `Streamdown` props pass through (`controls`, `icons`, `mermaid`, `linkSafety`,
 * `components`, `lineNumbers`, …).
 *
 * @example
 * <Markdown shikiTheme={["github-light", "github-dark"]}>{assistantText}</Markdown>
 */
export function Markdown({ className, shikiTheme = DEFAULT_SHIKI_THEME, ...rest }: MarkdownProps) {
  return (
    <div className={cx("pl-markdown", className)}>
      <Streamdown shikiTheme={shikiTheme} {...rest} />
    </div>
  );
}
