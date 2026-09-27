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

// React runtime — element factory + hooks, re-exported from the SAME react
// instance react-dom bundles here. A no-build plugin page has no JSX transform,
// so it needs createElement/Fragment to build the tree it hands to
// createRoot().render(); and it must NOT load a second copy of React — a second
// copy has its own hook dispatcher, so the page's own hooks would throw
// "Invalid hook call". Callers can destructure these, or reach for the `React`
// namespace (`React.createElement` / `React.useState`).
import * as React from "react";
export { React };
export {
  createElement,
  Fragment,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useCallback,
  useContext,
  useReducer,
  useId,
} from "react";

// Primitives: the box/label/chip vocabulary a plugin view builds on.
export { Button, Badge, Card, Tag } from "./primitives";

// Forms: the text field.
export { Input } from "./forms";

// Data: scroll container, and the inline status alert.
export { ScrollArea, Alert } from "./data";

// AI kit: the copy-to-clipboard code block (no syntax-highlighting dependency).
export { CodeBlock } from "./ai";
