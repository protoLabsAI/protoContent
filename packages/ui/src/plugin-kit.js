// @protolabsai/ui/plugin-kit — the protoAgent console handshake for plugin iframe
// pages, wired to the DS. The console (protoAgent ADR 0038 theming bridge) posts a
// CURATED theme — `{ bg, bgPanel, fg, fgMuted, brand, border }`, read from the
// console's own CSS vars — NOT the full --pl-* set. This bridges those six keys onto
// the --pl-* tokens that plugin-kit.css components consume, so the DS components
// re-skin to the operator's live theme. The rest of the --pl-* tokens keep the kit's
// (coherent dark) defaults. See protoAgent docs/guides/plugin-views.md +
// examples/plugins/chat_example.
//
// This file is an ES MODULE (top-level `export`s) — a classic `<script src>` can't
// parse it (`Unexpected token 'export'`). The no-build pattern is a dynamic import,
// which also resolves the slug-aware base at runtime (a static specifier can't):
//   const kit = await import(base + "/_ds/plugin-kit.js");
//   kit.initPluginView(); await kit.apiFetch("/api/plugins/<id>/x");
// (A static `import { initPluginView } from ".../plugin-kit.js"` works too when the
// path is fixed.) `window.protoPluginView` is set as a side effect on load — a
// devtools-poking convenience, NOT a classic-`<script src>` entry point.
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
// The console's first `protoagent:init` — the bearer handshake. apiFetch awaits it
// (bounded) when we're embedded, so a view's very first request never goes out
// unauthenticated: the console posts init on iframe `load` (after the page's own
// scripts have run) and again on our `ready` ping, so a fetch fired from module
// scope used to beat the bearer and 401 on every token-gated host.
let handshakeDone = false;
let resolveHandshake = null;
const handshake = new Promise((resolve) => {
  resolveHandshake = resolve;
});
let listening = false;
const HANDSHAKE_WAIT_MS = 2000;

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
    // Even a null token is an answer (an open-mode host): the handshake happened.
    if (!handshakeDone) {
      handshakeDone = true;
      resolveHandshake();
    }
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
  ensureListening();
  return { getToken };
}

function embedded() {
  try {
    return typeof window !== "undefined" && !!window.parent && window.parent !== window;
  } catch (_) {
    return false; // cross-origin / detached parent — treat as top-level
  }
}

/** Register the message listener once and announce readiness to the console. It posts
 *  `protoagent:init` (bearer + theme) on our iframe's `load` event, but a page registers
 *  THIS listener asynchronously (it dynamic-import()s the kit, then calls us), so that
 *  post can land before we're listening and be dropped — the view then renders with the
 *  kit's default theme until a manual theme switch. The console re-sends
 *  `protoagent:init` on this ping, closing the race. Best-effort: a top-level / detached
 *  context simply skips the ping (the console's load-time post + retry still cover
 *  those). Idempotent — apiFetch calls it too, so a page that never called
 *  initPluginView still gets the bearer. */
function ensureListening() {
  if (listening) return;
  listening = true;
  window.addEventListener("message", onMessage);
  try {
    if (embedded()) window.parent.postMessage({ type: "protoagent:ready" }, "*");
  } catch (_) {
    /* cross-origin / detached parent — ignore */
  }
}

/** Resolves (to the bearer, or null on an open-mode host) once the console's handshake
 *  has landed — immediately when it already has, or when we're not embedded at all (a
 *  top-level page has no console to wait for). Bounded by `timeoutMs` so a host that
 *  never posts (an older console, a detached frame) can't hang a view forever: after
 *  the wait the request simply goes out with whatever we have. */
export function whenReady(timeoutMs = HANDSHAKE_WAIT_MS) {
  if (handshakeDone || !embedded()) return Promise.resolve(token);
  ensureListening();
  return Promise.race([handshake, new Promise((resolve) => setTimeout(resolve, timeoutMs))]).then(() => token);
}

/** The captured bearer token (null until the handshake delivers one). */
export function getToken() {
  return token;
}

// A plugin view is served at `/plugins/<id>/...` in the host window, but at
// `/agents/<slug>/plugins/<id>/...` when reached through the protoAgent fleet proxy
// (ADR 0042). The prefix before "/plugins/" is therefore the slug-aware base every
// same-origin request must keep, or a root-absolute `/api/...` silently escapes the
// proxy and hits the HOST agent instead of the proxied member.
function pluginBase() {
  if (typeof location === "undefined") return "";
  const path = location.pathname;
  const i = path.indexOf("/plugins/");
  return i > 0 ? path.slice(0, i) : "";
}

/** Resolve a root-absolute path (`/api/...`, an asset URL, …) against the slug-aware
 *  base, so the same view works in the host window and under the fleet proxy. Full
 *  URLs, relative paths, and already-prefixed paths pass through untouched. */
export function apiUrl(path) {
  if (typeof path !== "string" || path[0] !== "/" || path.startsWith("//")) return path;
  const base = pluginBase();
  if (!base || path === base || path.startsWith(base + "/")) return path;
  return base + path;
}

/** Same-origin fetch with the bearer token attached when present. String paths are
 *  resolved through `apiUrl`, so `apiFetch("/api/plugins/<id>/x")` reaches the right
 *  agent in the host window AND under the fleet proxy — no manual base derivation.
 *  Awaits the console's bearer handshake first (see `whenReady`), so a request fired
 *  from a page's module scope — before `protoagent:init` could possibly have arrived —
 *  still carries the bearer instead of 401ing on a token-gated host. */
export async function apiFetch(input, init) {
  await whenReady();
  const opts = init || {};
  const headers = new Headers(opts.headers || {});
  if (token) headers.set("Authorization", "Bearer " + token);
  return fetch(typeof input === "string" ? apiUrl(input) : input, { ...opts, headers });
}

// Side-effect global, set when this module loads — handy for devtools poking. NOT a
// classic-`<script src>` path: the top-level `export`s above make this an ES module,
// so a non-module script tag fails to parse and never reaches this line. Consume the
// kit via dynamic `import()` (see the header).
if (typeof window !== "undefined") {
  window.protoPluginView = { initPluginView, getToken, whenReady, apiFetch, apiUrl };
}
