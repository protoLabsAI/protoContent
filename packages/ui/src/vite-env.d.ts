// Ambient types for Vite's `?raw` import suffix — resolves a module to the file's raw text.
// EmbeddedFrames.stories.tsx imports `@protolabsai/ui-css/styles/embed.css?raw` to inline the
// stylesheet text into a sandboxed iframe srcdoc. Declared locally (rather than referencing
// vite/client) so `tsc --noEmit` stays self-contained — the only vite type this package needs.
declare module "*?raw" {
  const content: string;
  export default content;
}
