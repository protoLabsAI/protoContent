// @protolabsai/ui/plugin-kit — the ADR 0026 console handshake for protoAgent
// plugin iframe pages. Replaces the broken substring stub that shipped copy-pasted
// across plugins (it only mapped bg/accent onto private vars and dropped every other
// token). This applies the console's FULL --pl-* theme bundle to :root and captures
// the bearer token for same-origin API calls.
//
// Two ways to use it (no build step required for either):
//   1. <script type="module">: import { initPluginView } from ".../plugin-kit.js"
//   2. classic <script src=".../plugin-kit.js">: use the window.protoPluginView global
// Or just inline the snippet from docs/how-to/build-a-plugin-view.md.

let token = null;
const listeners = new Set();

/** Apply only DS custom properties from a theme map to :root — a stray key can
 *  never set an arbitrary CSS property. */
function applyTheme(theme) {
  if (!theme || typeof theme !== "object") return;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme)) {
    if (k.startsWith("--pl-")) root.style.setProperty(k, String(v));
  }
}

function onMessage(e) {
  const d = e && e.data;
  if (!d || d.type !== "protoagent:init") return;
  if (d.token) token = d.token;
  applyTheme(d.theme);
  for (const fn of listeners) {
    try {
      fn({ token, theme: d.theme });
    } catch (_) {
      /* a listener throwing must not break the handshake */
    }
  }
}

/** Start listening for the console handshake. Call once on load. `onInit` (optional)
 *  fires every time the console (re)sends tokens/theme — e.g. on a live theme switch.
 *  Returns a small handle with the current token. */
export function initPluginView(onInit) {
  if (typeof onInit === "function") listeners.add(onInit);
  window.addEventListener("message", onMessage);
  // Announce readiness so a console that waits for it sends the init eagerly.
  try {
    window.parent && window.parent.postMessage({ type: "protoagent:ready" }, "*");
  } catch (_) {
    /* sandboxed / no parent */
  }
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
