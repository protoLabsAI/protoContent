import { useMemo, type ComponentProps } from "react";
import { Streamdown, defaultRehypePlugins, defaultRemarkPlugins } from "streamdown";
import type { ControlsConfig, IconMap, PluginConfig, ThemeInput } from "streamdown";
import { createCodePlugin } from "@streamdown/code";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { cx } from "./internal";
import { ImageControlsContext, MarkdownImage, type ImageControlsConfig } from "./markdown-image";
import { BlockquoteCopyContext, MarkdownBlockquote } from "./markdown-blockquote";

// Surface streamdown's config types so consumers configure `Markdown` without
// reaching into the peer dep directly (and so the `./ai` re-export carries them).
export type { ControlsConfig, IconMap, ThemeInput };
export type { ImageControlsConfig };

/** The DS `controls` shape: streamdown's `ControlsConfig` (code / table / mermaid
 *  chrome) plus the DS-owned `blockquote` quote-copy button. `false` turns all chrome
 *  off; an object configures per surface. The `blockquote` key is DS-only (stripped
 *  before reaching streamdown) — `blockquote: false` or `{ copy: false }` drops the
 *  quote copy button, every other form keeps it on. */
export type MarkdownControlsConfig =
  | boolean
  | (Exclude<ControlsConfig, boolean> & { blockquote?: boolean | { copy?: boolean } });

/** Default Shiki theme pair `[light, dark]`. The DS renders the *dark* palette in
 *  both themes (see markdown.css) — code wells stay a dark surface, a deliberate,
 *  common choice — so in practice the dark half of this pair is what shows. Pass
 *  your own `shikiTheme` (and add a light-mode rule) to opt into light code wells. */
const DEFAULT_SHIKI_THEME: [ThemeInput, ThemeInput] = ["github-light", "github-dark"];

// streamdown ships GFM + sanitize/harden but NO math, and its `remarkPlugins` /
// `rehypePlugins` props *replace* the built-in defaults rather than extend them. So
// we spread the defaults back in and append math — rehype-katex runs last (after
// harden) so its output survives sanitization. Glyph layout needs `katex.min.css`
// (opt-in; see the docstring); without it math renders as plain markup, not broken.
// remark-math itself is built per-render from the `math` prop (single-`$` toggle), so
// only the GFM/harden defaults are hoisted here; math is appended in the component.
const BASE_REMARK_PLUGINS = Object.values(defaultRemarkPlugins);
const DEFAULT_REHYPE_PLUGINS = [...Object.values(defaultRehypePlugins), rehypeKatex];

/** Backslash-escape a `$` that's immediately before a digit and not already escaped
 *  (nor the second `$` of a `$$` display fence). With single-`$` inline math ON (the
 *  default), remark-math otherwise parses the span between two currency amounts in a
 *  paragraph as LaTeX — "$180M total raised … $600M" renders in KaTeX serif-italic. A
 *  `$` before a digit is virtually always currency; escaping it leaves a literal `$`.
 *  Genuine inline math opens on a non-digit (`$x^2$`) and `$$…$$` display math both
 *  survive untouched. Mirrors protoAgent's `escapeCurrencyDollars` (protoAgent#1983). */
function escapeCurrencyDollars(md: string): string {
  return md.replace(/(?<![\\$])\$(?=\d)/g, "\\$");
}

/** remark plugin: rewrite ```mermaid fences to a plain code language so streamdown's
 *  mermaid engine never runs. mermaid is the heaviest dep and does async DOM work that
 *  can lock up the tab on re-render or a failed render, so it's off by default (opt in
 *  with `renderMermaid`). A tiny recursive mdast walk — no unist-util-visit dep. */
function mermaidToCodeBlock() {
  return (tree: unknown) => {
    const walk = (node: { type?: string; lang?: string; children?: unknown[] }) => {
      if (!node || typeof node !== "object") return;
      if (node.type === "code" && node.lang === "mermaid") node.lang = "text";
      if (Array.isArray(node.children)) node.children.forEach((c) => walk(c as typeof node));
    };
    walk(tree as { children?: unknown[] });
  };
}

/** Chat-sensible chrome default: keep **copy** (useful in an AI bubble), drop
 *  **download** + **fullscreen**. Fullscreen especially opens a portal *outside*
 *  `.pl-markdown` that the DS scope can't theme. Pass `controls={true}` for the full
 *  set, or your own `ControlsConfig` per surface. (Image chrome is separate: the
 *  DS-owned action cluster on every image, gated by the `imageControls` prop — its
 *  fullscreen is safe because the DS `Lightbox` is styled by global `pl-*` rules.)
 *  Blockquotes get a DS-owned quote-copy button (on by default). */
const DEFAULT_CONTROLS: MarkdownControlsConfig = {
  code: { copy: true, download: false },
  table: { copy: true, download: false, fullscreen: false },
  mermaid: { copy: true, download: false, fullscreen: false, panZoom: true },
  blockquote: { copy: true },
};

/** External links open directly (new tab, `rel="noopener"`). streamdown's
 *  confirm-before-navigate gate is OFF by default — a per-link interstitial is
 *  friction in a chat, and it's separate from XSS hardening (which stays on). Pass
 *  `linkSafety={{ enabled: true }}` to bring the gate back. */
const DEFAULT_LINK_SAFETY = { enabled: false };

export type MarkdownProps = Omit<ComponentProps<typeof Streamdown>, "children" | "controls"> & {
  /** Markdown source. Pass the *growing* string while streaming — incomplete
   *  tokens are hardened (`parseIncompleteMarkdown`, streamdown's default) so a
   *  half-written code fence / table / link doesn't flash broken mid-stream. */
  children: string;
  /** Interactive-chrome switches: code/table/mermaid copy-download-fullscreen (as
   *  streamdown's `ControlsConfig`) plus the DS blockquote quote-copy button. Defaults
   *  to copy-only chrome with the quote button on. `false` turns all of it off; pass
   *  `true` for streamdown's full set, or an object per surface. Disable just the quote
   *  button with `{ blockquote: false }` or `{ blockquote: { copy: false } }`. */
  controls?: MarkdownControlsConfig;
  /** Render ```mermaid fences as live diagrams (streamdown's mermaid engine).
   *  **Off by default**: mermaid is the heaviest dependency and does async DOM work
   *  that can lock up the tab on re-render or a failed render — so fences render as a
   *  themed code block. Set this to opt into live diagrams. */
  renderMermaid?: boolean;
  /** Per-button switches for the image action cluster (download / fullscreen /
   *  open-in-new-tab, top-right of every image, hover-revealed — always visible on
   *  touch). All default **on**; set a flag to `false` to drop that button. Mirrors
   *  the `controls` pattern for code/table/mermaid chrome. */
  imageControls?: ImageControlsConfig;
  /** Inline-math (`$…$`) handling. Defaults: single-`$` inline math stays **on** (models
   *  emit `$x^2$`), and a **currency guard** treats a `$` before a digit as a literal
   *  dollar — so two amounts in one paragraph ("$180M … $600M") no longer render the
   *  span between them as LaTeX. Escape hatches:
   *  - `math={{ singleDollar: false }}` — strict `$$…$$`-only math; no single-`$` at all
   *    (the guard becomes a no-op, since there's nothing to mis-parse).
   *  - `math={{ currencyGuard: false }}` — raw remark-math single-`$` behavior (opt back
   *    into the currency-as-math parse; only do this if your surface never shows amounts). */
  math?: { singleDollar?: boolean; currencyGuard?: boolean };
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
 * **`streamdown` + `@streamdown/code` are optional peers** — install both where you
 * use this: `npm i streamdown @streamdown/code`. streamdown 2.5 no longer bundles a
 * highlighter; `@streamdown/code` supplies the Shiki plugin (`<Markdown>` wires it in)
 * and pulls Shiki, which lazy-loads one grammar chunk per language on demand — so the
 * highlighter never lands in your initial bundle. (Mermaid stays off by default; live
 * diagrams via `renderMermaid` additionally need the `@streamdown/mermaid` plugin.)
 *
 * **Opt-in stylesheets** (kept out of `styles.css` so non-markdown consumers don't
 * pay for them):
 * - **Math glyphs** — math (`$…$`, `$$…$$`) is parsed by default; add
 *   `import "katex/dist/katex.min.css"` to style the glyphs (without it, math renders
 *   as plain markup, not broken). A `$` before a digit is treated as currency, not a
 *   math opener (see the `math` prop) — so amounts in a paragraph don't turn into LaTeX.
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
 * **Chrome controls** default to copy-only (download + fullscreen off — a chat bubble
 * rarely needs them, and fullscreen opens a portal outside `.pl-markdown` the DS can't
 * theme), plus a DS-owned **quote-copy** button on every blockquote (copies the quote
 * as plain text). Pass `controls={true}` for streamdown's full set, or a
 * `MarkdownControlsConfig` per surface:
 * ```tsx
 * <Markdown controls={true}>{text}</Markdown> // copy + download + fullscreen back on
 * <Markdown controls={{ blockquote: false }}>{text}</Markdown> // drop the quote button
 * ```
 * The `blockquote` key is DS-only — it's stripped before the config reaches streamdown.
 *
 * **Images** get a DS-owned action cluster (top-right, hover/focus-revealed, always
 * visible on touch): **download**, **fullscreen** (the DS `Lightbox` overlay — safe
 * where streamdown's table fullscreen isn't, because it's styled by globally-loaded
 * `pl-*` rules, not the `.pl-markdown` scope), and **open in new tab**. All on by
 * default; gate per-surface with `imageControls`:
 * ```tsx
 * <Markdown imageControls={{ download: false }}>{text}</Markdown>
 * ```
 *
 * All `Streamdown` props pass through (`controls`, `icons`, `mermaid`, `linkSafety`,
 * `components`, `lineNumbers`, …). A consumer `components.img` still overrides the
 * built-in image renderer.
 *
 * **Line numbers default OFF.** streamdown defaults `lineNumbers` to `true` and
 * renders the gutter purely via `before:` Tailwind utilities (no `data-streamdown`
 * hook), so the DS can theme neither it nor the classes (consumers don't scan
 * `node_modules/streamdown` into Tailwind) — the gutter renders unstyled and shoves
 * code sideways. Until there's a themable hook the DS overrides the default to
 * `false`; pass `lineNumbers` explicitly to opt back in.
 *
 * @example
 * <Markdown shikiTheme={["github-light", "github-dark"]}>{assistantText}</Markdown>
 */
export function Markdown({
  children,
  className,
  shikiTheme = DEFAULT_SHIKI_THEME,
  controls = DEFAULT_CONTROLS,
  linkSafety = DEFAULT_LINK_SAFETY,
  lineNumbers = false,
  renderMermaid = false,
  imageControls,
  components,
  math,
  remarkPlugins,
  rehypePlugins,
  plugins,
  ...rest
}: MarkdownProps) {
  const singleDollar = math?.singleDollar ?? true;
  const currencyGuard = math?.currencyGuard ?? true;

  // Build math's remark plugin per-render so the `singleDollar` toggle flows into
  // remark-math's options (the `remarkPlugins` prop only *appends*, so a consumer can't
  // reconfigure our instance — the DS has to own it). GFM/harden defaults stay hoisted.
  const defaultRemarkPluginsWithMath = useMemo(
    () => [
      ...BASE_REMARK_PLUGINS,
      [remarkMath, { singleDollarTextMath: singleDollar }] as [typeof remarkMath, { singleDollarTextMath: boolean }],
    ],
    [singleDollar],
  );

  // Currency guard runs on the raw string: remark-math tokenizes at *parse* time, so a
  // remark transform can't un-parse `$180M … $600M` — the only lever is escaping the
  // `$` before it reaches the tokenizer. Moot when single-`$` math is off (nothing to
  // mis-parse), so skip the pass entirely there.
  const source = useMemo(
    () => (singleDollar && currencyGuard ? escapeCurrencyDollars(children) : children),
    [children, singleDollar, currencyGuard],
  );
  // streamdown 2.5 ships no built-in highlighter — the Shiki plugin moved to the
  // separate `@streamdown/code` package the host wires in (without it, code renders as
  // raw, uncoloured spans). Build it from `shikiTheme`: streamdown reads the plugin's
  // getThemes() in preference to the `shikiTheme` prop, so the themes must flow through
  // here for a consumer's override to take. Memoised so it isn't rebuilt each render.
  //
  // The assertion bridges a version skew: `@streamdown/code` pins shiki@3 while
  // streamdown's own bundled types resolve shiki to a different major, so their
  // structurally-identical `CodeHighlighterPlugin`s differ only in shiki's
  // `BundledLanguage` string union — inert at runtime; the plugin satisfies streamdown.
  const code = useMemo(
    () => createCodePlugin({ themes: shikiTheme }) as NonNullable<PluginConfig["code"]>,
    [shikiTheme],
  );
  // Flags flow to MarkdownImage via context (not an inline closure in `components`,
  // which would be a new component type every render and remount every image on each
  // streaming tick). Memoised on the primitive flags so a fresh `imageControls`
  // object literal per render doesn't churn the provider value.
  const imageControlsValue = useMemo<ImageControlsConfig>(
    () => ({
      download: imageControls?.download !== false,
      fullscreen: imageControls?.fullscreen !== false,
      openInNewTab: imageControls?.openInNewTab !== false,
    }),
    [imageControls?.download, imageControls?.fullscreen, imageControls?.openInNewTab],
  );
  // The blockquote quote-copy button is a DS-only control, so resolve its flag here and
  // flow it to MarkdownBlockquote via context (same stable-component reason as images).
  // On unless explicitly off: `controls={false}`, `blockquote: false`, or
  // `blockquote: { copy: false }` turn it off; every other shape keeps it on.
  const blockquoteCopy = useMemo(() => {
    if (controls === false) return false;
    if (controls === true || controls == null) return true;
    const bq = controls.blockquote;
    if (bq === undefined || bq === true) return true;
    if (bq === false) return false;
    return bq.copy !== false;
  }, [controls]);
  // streamdown knows nothing about the `blockquote` key — strip it before it reaches
  // `<Streamdown>` so its own chrome config stays exactly what it understands.
  const streamdownControls = useMemo<ControlsConfig>(() => {
    if (typeof controls !== "object" || controls === null) return controls;
    const { blockquote: _blockquote, ...chrome } = controls;
    return chrome;
  }, [controls]);
  return (
    <div className={cx("pl-markdown", className)}>
      <BlockquoteCopyContext.Provider value={blockquoteCopy}>
        <ImageControlsContext.Provider value={imageControlsValue}>
          <Streamdown
            shikiTheme={shikiTheme}
            // `code` first so it's the default highlighter, then any consumer plugins
            // (mermaid / math / cjk / a custom `code`) win on merge.
            plugins={{ code, ...plugins }}
            controls={streamdownControls}
            linkSafety={linkSafety}
            lineNumbers={lineNumbers}
            // DS image + blockquote renderers first, consumer `components` override wins.
            components={{ img: MarkdownImage, blockquote: MarkdownBlockquote, ...components }}
            // Defaults (GFM + math) first, then the mermaid→code guard (unless opted in),
            // then consumer plugins.
            remarkPlugins={[
              ...defaultRemarkPluginsWithMath,
              ...(renderMermaid ? [] : [mermaidToCodeBlock]),
              ...(remarkPlugins ?? []),
            ]}
            rehypePlugins={[...DEFAULT_REHYPE_PLUGINS, ...(rehypePlugins ?? [])]}
            {...rest}
          >
            {source}
          </Streamdown>
        </ImageControlsContext.Provider>
      </BlockquoteCopyContext.Provider>
    </div>
  );
}
