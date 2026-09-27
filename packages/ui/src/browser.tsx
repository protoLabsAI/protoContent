// browser.tsx — the plugin-safe browser export surface for protoAgent plugin
// iframe pages (ADR 0026 console views, protoContent#507). Bundled by
// scripts/build-browser-bundle.mjs into dist/ui.esm.js: ONE self-contained ESM
// file (React + react-dom + the components below, all inlined) that a no-build
// plugin page can `import` via <script type="module">, alongside plugin-kit.css.
//
// Keep this list EXPLICIT and plugin-facing — only the public components a
// plugin view actually needs, each imported from its live module, with no
// renamed APIs. Don't re-export whole barrels: names collide across modules and
// a barrel would drag unrelated code into the bundle.

// Mount point for the iframe's React tree.
export { createRoot } from "react-dom/client";

// Primitives: the box/label/chip vocabulary a plugin view builds on.
export { Button, Badge, Card, Tag } from "./primitives";

// Forms: the text field.
export { Input } from "./forms";

// Data: scroll container, and the inline status alert.
export { ScrollArea, Alert } from "./data";

// AI kit: the copy-to-clipboard code block (no syntax-highlighting dependency).
export { CodeBlock } from "./ai";
