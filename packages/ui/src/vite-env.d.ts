// Ambient types for Vite's `?raw` import suffix — resolves a module to the file's raw text.
// EmbeddedFrames.stories.tsx imports `@protolabsai/ui-css/styles/embed.css?raw` to inline the
// stylesheet text into a sandboxed iframe srcdoc. Declared locally (rather than referencing
// vite/client) so `tsc --noEmit` stays self-contained — the only vite type this package needs.
declare module "*?raw" {
  const content: string;
  export default content;
}

// The design package's plain-ESM token module ships no .d.ts. Data.stories.tsx reads
// the dark/light colour maps from it to render FlowNode in both themes at once (the
// tokens.json path needs a JSON import attribute node's story-render tests lack).
// Typed narrowly to just what the stories use.
declare module "@protolabsai/design/tokens" {
  export const tokens: { color: Record<string, unknown> };
  export const light: { color: Record<string, unknown> };
  export function flatten(
    obj: Record<string, unknown>,
    prefix?: string,
    acc?: Record<string, string>,
  ): Record<string, string>;
}
