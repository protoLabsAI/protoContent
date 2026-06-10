// @protolabsai/ui/plugin-kit — the protoAgent console handshake for plugin iframe
// pages, wired to the DS. The console (protoAgent ADR 0038 theming bridge) posts a
// CURATED theme — `{ bg, bgPanel, fg, fgMuted, brand, border }`, read from the
// console's own CSS vars — NOT the full --pl-* set. This bridges those six keys onto
// the --pl-* tokens that plugin-kit.css components consume, so the DS components
// re-skin to the operator's live theme. The rest of the --pl-* tokens keep the kit's
// (coherent dark) defaults. See protoAgent docs/guides/plugin-views.md +
// examples/plugins/chat_example.
//
// Two ways to use it (no build step for either):
//   1. <script type="module">: import { initPluginView } from ".../plugin-kit.js"
//   2. classic <script src=".../plugin-kit.js">: use the window.protoPluginView global
// Or inline the snippet from docs/how-to/build-a-plugin-view.md.

// Curated console key → the --pl-* token(s) the DS components actually read.
const TOKEN_MAP = {
  bg: ["--pl-color-bg"],
  bgPanel: ["--pl-color-bg-raised", "--pl-color-bg-subtle"],
  fg: ["--pl-color-fg"],
  fgMuted: ["--pl-color-fg-muted"],
  brand: ["--pl-color-accent"], // components key off --pl-color-accent (== brand lavender)
  border: ["--pl-color-border"],
};

let token = null;
const listeners = new Set();

/** Map the console's curated theme onto the DS --pl-* tokens on :root. Also passes
 *  through any key already in --pl-* form, so a future console that sends raw tokens
 *  Just Works. Unknown keys are ignored — a plugin page can never set an arbitrary
 *  CSS property this way. */
function applyTheme(theme) {
  if (!theme || typeof theme !== "object") return;
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme)) {
    if (value == null || value === "") continue;
    const v = String(value);
    if (key.startsWith("--pl-")) {
      root.style.setProperty(key, v);
      continue;
    }
    const targets = TOKEN_MAP[key];
    if (targets) for (const cssVar of targets) root.style.setProperty(cssVar, v);
  }
}

function onMessage(e) {
  const d = e && e.data;
  if (!d) return;
  // `protoagent:init` carries token + theme (after iframe load); `protoagent:theme`
  // is the live re-theme on an operator theme switch.
  if (d.type === "protoagent:init") {
    if (d.token) token = d.token;
    applyTheme(d.theme);
  } else if (d.type === "protoagent:theme") {
    applyTheme(d.theme);
  } else {
    return;
  }
  for (const fn of listeners) {
    try {
      fn({ token, theme: d.theme });
    } catch (_) {
      /* a listener throwing must not break the handshake */
    }
  }
}

/** Start listening for the console handshake. Call once on load. `onInit` (optional)
 *  fires on the initial bearer+theme AND on every live re-theme. Returns a handle
 *  with the current token. */
export function initPluginView(onInit) {
  if (typeof onInit === "function") listeners.add(onInit);
  window.addEventListener("message", onMessage);
  return { getToken };
}

/** The captured bearer token (null until the handshake delivers one). */
export function getToken() {
  return token;
}

/** Same-origin fetch with the bearer token attached when present. */
export function apiFetch(input, init) {
  const opts = init || {};
  const headers = new Headers(opts.headers || {});
  if (token) headers.set("Authorization", "Bearer " + token);
  return fetch(input, { ...opts, headers });
}

// Expose a global for classic <script src> (no-build) pages that can't use imports.
if (typeof window !== "undefined") {
  window.protoPluginView = { initPluginView, getToken, apiFetch };
}
