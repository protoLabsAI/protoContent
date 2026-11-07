import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useRef, useState } from "react";
import "katex/dist/katex.min.css"; // opt-in: glyph styling for $…$ / $$…$$ math
import { Markdown } from "./markdown";
import { Conversation, Message } from "./ai";

const meta: Meta = { title: "Components/Markdown" };
export default meta;
type Story = StoryObj;

// The acceptance fixture from protoContent #298 — every markdown construct the
// renderer must theme. If this renders fully on-brand, the issue is satisfied.
const SMOKE = `# H1 — Markdown smoke test

## H2 heading
### H3 heading
#### H4 heading

A paragraph with **bold**, *italic*, ***bold italic***, \`inline code\`, ~~strikethrough~~,
a [link](https://example.com), and a footnote.[^1]

> A blockquote.
> > Nested blockquote.

- Unordered item
  - Nested unordered item
    - Deeper
- Another item with \`code\`

1. Ordered item
2. Second item
   1. Nested ordered

- [ ] Open task
- [x] Done task

Inline math: $E = mc^2$. Block math:

$$\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}$$

\`\`\`ts
// fenced code block — Shiki highlight + copy/download chrome
export function add(a: number, b: number): number {
  return a + b;
}
\`\`\`

\`\`\`mermaid
flowchart LR
  A[Start] --> B{Choice}
  B -->|yes| C[OK]
  B -->|no| D[Stop]
\`\`\`

| Column A | Column B | Numeric |
| -------- | -------- | ------: |
| alpha    | first    |   1,024 |
| beta     | second   |   2,048 |
| gamma    | third    |   4,096 |

![protoLabs placeholder](https://placehold.co/640x200/1a1a1f/9b87f2?text=protoLabs.studio)

---

Final paragraph after a horizontal rule.

[^1]: The footnote definition.
`;

// Streaming demo fixture — deliberately light. Mermaid and math are expensive to
// re-render, and re-rendering on every 40ms tick (a streamed mermaid fence re-runs the
// diagram each time it's "complete") is a memory/CPU trap. Text + code + table is
// enough to show incomplete-token hardening without that cost.
const STREAM_DOC = `## Streaming markdown

The text grows token-by-token, and **incomplete markup is hardened** — a half-written
code fence or table never flashes broken mid-stream.

\`\`\`ts
export async function run(steps: Step[]) {
  for (const step of steps) await step();
}
\`\`\`

| Stage | Status |
| ----- | ------ |
| parse | done   |
| build | done   |
| ship  | live   |

- hardened code fences
- hardened tables
- a [link](https://example.com) that stays intact
`;

/** The full element audit (#298 acceptance). Headings, lists, task lists, tables,
 *  code (Shiki + chrome), mermaid, math, footnotes, images — all on-brand. */
export const SmokeTest: Story = {
  render: () => (
    <div style={{ maxWidth: 760, padding: 24 }}>
      <Markdown>{SMOKE}</Markdown>
    </div>
  ),
};

/** Rendered inside an assistant `<Message>` bubble — the real chat surface. */
export const InChat: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div style={{ height: "100vh" }}>
      <Conversation>
        <Message role="user">Show me a typed add function and a quick table.</Message>
        <Message role="assistant">
          <Markdown>{`Here's a small typed helper:

\`\`\`ts
export const add = (a: number, b: number): number => a + b;
\`\`\`

And the results:

| Input | Output |
| ----- | -----: |
| 1, 2  |      3 |
| 5, 8  |     13 |
`}</Markdown>
        </Message>
      </Conversation>
    </div>
  ),
};

/** Controls override: the default is copy-only (download + fullscreen off). Pass
 *  `controls={true}` to bring the full set back (#297 — "decide what a chat needs").
 *  Hover the table to reveal its action cluster. */
export const FullControls: Story = {
  render: () => (
    <div style={{ maxWidth: 760, padding: 24 }}>
      <Markdown controls={true}>
        {`| Feature  | State |\n| -------- | ----- |\n| copy     | on    |\n| download | on    |\n\n\`\`\`bash\nnpm i streamdown\n\`\`\`\n`}
      </Markdown>
    </div>
  ),
};

/** Image action cluster (upstream protoAgent#1960): every image gets top-right
 *  download / fullscreen / open-in-new-tab chrome — hover or focus the image to
 *  reveal it (always visible on touch). Fullscreen opens the DS `Lightbox` overlay.
 *  `imageControls` gates each button per surface, mirroring `controls`. */
export const ImageControls: Story = {
  render: () => (
    <div style={{ maxWidth: 760, padding: 24, display: "grid", gap: 8 }}>
      <Markdown>
        {`All three controls (the default) — hover the image:

![protoLabs placeholder](https://placehold.co/640x220/1a1a1f/9b87f2?text=hover+for+actions)`}
      </Markdown>
      <Markdown imageControls={{ download: false, openInNewTab: false }}>
        {`\`imageControls={{ download: false, openInNewTab: false }}\` — fullscreen only:

![fullscreen only](https://placehold.co/640x160/1a1a1f/9b87f2?text=fullscreen+only)`}
      </Markdown>
      <Markdown imageControls={{ download: false, fullscreen: false, openInNewTab: false }}>
        {`Everything off — a plain image, no chrome:

![no controls](https://placehold.co/640x120/1a1a1f/9b87f2?text=no+controls)`}
      </Markdown>
      <Markdown>
        {`A broken source renders the fallback text instead of dead chrome:

![broken image](https://ds.invalid/missing.png)`}
      </Markdown>
    </div>
  ),
};

/** Streaming hardening: the string grows token-by-token; an in-flight code fence
 *  / table never flashes broken (parseIncompleteMarkdown). Press replay. */
export const Streaming: Story = {
  render: () => {
    function Demo() {
      const [n, setN] = useState(STREAM_DOC.length);
      const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
      const play = () => {
        clearInterval(timer.current);
        setN(0);
        timer.current = setInterval(() => {
          setN((prev) => {
            if (prev >= STREAM_DOC.length) {
              clearInterval(timer.current);
              return prev;
            }
            return Math.min(prev + 12, STREAM_DOC.length);
          });
        }, 40);
      };
      useEffect(() => () => clearInterval(timer.current), []);
      return (
        <div style={{ maxWidth: 760, padding: 24 }}>
          <button
            type="button"
            className="pl-btn"
            onClick={play}
            style={{ marginBottom: 16 }}
          >
            Replay stream
          </button>
          <Markdown>{STREAM_DOC.slice(0, n)}</Markdown>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Blockquote copy button (upstream protoLabsAI/protoAgent#4773): hover or focus a
 *  quote to reveal the copy button (always visible on touch); it copies plain text
 *  (no `>` or formatting); only the outermost quote gets a button; opt out with
 *  `controls={{ blockquote: false }}`. */
export const BlockquoteCopy: Story = {
  render: () => (
    <div style={{ maxWidth: 760, padding: 24, display: "grid", gap: 8 }}>
      <Markdown>
        {`The default copy button — hover or focus the quote:

> The button lifts the quote out as **plain text** — *formatting* dropped,
> a [link](https://example.com) flattened to its label.
>
> A second paragraph, blank-line separated, copies along with the first.`}
      </Markdown>
      <Markdown>
        {`A nested quote — only the outermost quote gets a button:

> outer
> > inner`}
      </Markdown>
      <Markdown controls={{ blockquote: false }}>
        {`\`controls={{ blockquote: false }}\` — opt out, no copy button:

> A quote with no copy chrome at all.`}
      </Markdown>
    </div>
  ),
};
