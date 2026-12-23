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

// A theme value is a CSS colour / length / font stack — never anything that can make
// the page fetch (`url(…)`, `image-set(…)`, `src(…)`, …) or break out of the custom
// property (`;`, braces, `\` escapes, `<`). Keeps a hostile or compromised host from
// turning the theme bridge into a tracking / exfiltration beacon.
const THEME_VALUE_CHARS = /^[#a-zA-Z0-9 .,%()+\-/*'"_]*$/;
const THEME_VALUE_FETCHERS = /(url|image|image-set|cross-fade|element|src|expression|paint)\s*\(/i;
// A --pl-* passthrough key must be a plain custom-property name.
const THEME_PASSTHROUGH_KEY = /^--pl-[a-z0-9-]+$/;
const THEME_VALUE_MAX = 256;

function safeThemeValue(value) {
  if (value == null || value === "") return null;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const v = String(value).trim();
  if (!v || v.length > THEME_VALUE_MAX) return null;
  if (!THEME_VALUE_CHARS.test(v) || THEME_VALUE_FETCHERS.test(v)) return null;
  return v;
}

/** Map the console's curated theme onto the DS --pl-* tokens on :root. Also passes
 *  through any key already in plain --pl-* form, so a future console that sends raw
 *  tokens Just Works. Unknown keys are ignored — a plugin page can never set an
 *  arbitrary CSS property this way — and every value must be an inert CSS value
 *  (see `safeThemeValue`); anything else is dropped. */
function applyTheme(theme) {
  if (!theme || typeof theme !== "object") return;
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme)) {
    const v = safeThemeValue(value);
    if (v == null) continue;
    if (key.startsWith("--pl-")) {
      if (THEME_PASSTHROUGH_KEY.test(key)) root.style.setProperty(key, v);
      continue;
    }
    const targets = Object.prototype.hasOwnProperty.call(TOKEN_MAP, key) ? TOKEN_MAP[key] : null;
    if (targets) for (const cssVar of targets) root.style.setProperty(cssVar, v);
  }
}

/** Only the host frame may speak the protoagent:* protocol. Any other window (a
 *  sibling iframe, a popup, a nested child frame) could otherwise set the bearer
 *  token, re-theme the view, inject bus events, or answer a pending state request.
 *  A top-level page has `window.parent === window`, so only its own posts pass.
 *
 *  The source check alone trusts WHATEVER page is our parent — including a foreign
 *  site that frames the view — so the message must also come from a console origin.
 *  In a browser the console usually serves plugin views same-origin (host window
 *  `/plugins/<id>/…`, fleet proxy `/agents/<slug>/plugins/<id>/…`). In the protoAgent
 *  desktop app it does NOT: the console runs on `tauri://localhost`
 *  (`http://tauri.localhost` on Windows) while plugin pages are served from
 *  `http://127.0.0.1:<port>` (see protoAgent apps/web/src/app/pluginFrameHandshake.ts).
 *  So we accept our own origin, or one of the console origins the protoAgent server
 *  already allows (`CONSOLE_ORIGIN_REGEX`, protoAgent src/a2a_impl/hosts.py) — the
 *  desktop shell and local dev consoles on localhost / 127.0.0.1. Everything else,
 *  including an opaque `"null"` origin, is refused. */
const CONSOLE_ORIGIN = /^(tauri:\/\/localhost|http:\/\/tauri\.localhost|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

function fromHost(e) {
  try {
    if (!e || typeof window === "undefined" || e.source !== window.parent) return false;
    const origin = e.origin;
    if (typeof origin !== "string" || !origin || origin === "null") return false;
    const own = typeof location !== "undefined" ? location.origin : undefined;
    if (typeof own === "string" && own && own !== "null" && origin === own) return true;
    return CONSOLE_ORIGIN.test(origin);
  } catch (_) {
    return false; // detached / inaccessible parent — ignore the message
  }
}

/** The targetOrigin for posts to the host frame: the parent's own origin when we can
 *  read it (a same-origin console), so a message can never land on a page that has
 *  navigated elsewhere. A cross-origin parent (the desktop app's `tauri://localhost`
 *  console framing a `127.0.0.1` view) throws on the read, and an opaque parent reads
 *  `"null"` — both fall back to `"*"`, which the handshake still needs there. */
function parentOrigin() {
  try {
    const o = window.parent.location.origin;
    if (typeof o === "string" && o && o !== "null") return o;
  } catch (_) {
    /* cross-origin parent — fall through */
  }
  return "*";
}

function onMessage(e) {
  if (!fromHost(e)) return;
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
  } else if (d.type === "protoagent:event") {
    // A forwarded bus frame (protoAgent#4805). Routed to onEvent taps + matching
    // subscriptions — never to the init/theme listeners below.
    handleEventFrame(d);
    return;
  } else if (d.type === "protoagent:state") {
    // The host's answer to a getState/setState request, matched by requestId.
    handleStateResponse(d);
    return;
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
    if (embedded()) window.parent.postMessage({ type: "protoagent:ready" }, parentOrigin());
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

// ---------------------------------------------------------------------------
// Event bus bridge (protoAgent#4805 — DS half)
//
// Before this, a view hand-rolled the bus over raw postMessage and got the fiddly
// bits wrong: topic naming, the `since` high-water mark on remount, its own-publish
// echo, and throttling. These helpers own that wire protocol so a view calls
// kit.subscribe/publish/onEvent instead.
//
// Wire protocol (the protoAgent console half is a separate card):
//   view → host  { type: "protoagent:subscribe",   id, patterns, since?, background? }
//   view → host  { type: "protoagent:unsubscribe", id }
//   view → host  { type: "protoagent:publish",     name, data, source }
//   host → view  { type: "protoagent:event",       seq, name, data, source? }
// The host stamps each forwarded frame with a monotonic `seq` and echoes the
// publisher's `source` so a view can drop its own publishes. `data` is opaque.
//
// Host-kept view state (needs a host that implements it — older hosts never answer,
// so these fall back to `undefined` rather than throw):
//   view → host  { type: "protoagent:state:get", key, requestId }
//   view → host  { type: "protoagent:state:set", key, state, requestId }
//   host → view  { type: "protoagent:state",     requestId, state? }

const STATE_WAIT_MS = 2000;
const subscriptions = new Set(); // { id, pats: string[], handler }
const eventTaps = new Set(); // raw onEvent(handler) taps — every forwarded frame
const pendingState = new Map(); // requestId -> finish(value)
const coalesceTimers = new Map(); // qualified topic -> pending setTimeout handle
let busSeq = 0; // local counter for subscription / request / publish ids
// This view instance's identity. Stamped on every publish as `source`; the host
// echoes it back on forwarded frames so subscribe can filter out own-publish echoes.
// Fresh per module instance (so a remount is a distinct publisher).
const SELF = makeSourceId();

function makeSourceId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return "v-" + crypto.randomUUID();
    }
  } catch (_) {
    /* no crypto — fall through */
  }
  return "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

// The plugin id from the view's own URL (`/plugins/<id>/...`), host window or fleet
// proxy alike — the namespace the host's registry.emit qualifies topics with (#4801).
function pluginId() {
  if (typeof location === "undefined") return "";
  const m = /\/plugins\/([^/]+)/.exec(location.pathname || "");
  return m ? m[1] : "";
}

// Identity of THIS view for per-view state (sessionStorage seq, host-kept state):
// the slug-base-stripped path, so the host window and the fleet proxy key the same.
function viewKey() {
  if (typeof location === "undefined") return "";
  const p = location.pathname || "";
  const i = p.indexOf("/plugins/");
  return i >= 0 ? p.slice(i) : p;
}

// Qualify a topic with the plugin id, but only when the id prefix is missing — the
// host's registry.emit does the same (#4801), so pre-qualified names pass through.
function qualifyTopic(name) {
  const id = pluginId();
  if (!id || typeof name !== "string") return name;
  return name === id || name.startsWith(id + ":") ? name : id + ":" + name;
}

function postToParent(msg) {
  ensureListening();
  try {
    if (embedded()) window.parent.postMessage(msg, parentOrigin());
  } catch (_) {
    /* cross-origin / detached parent — best effort */
  }
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Topic patterns support `*` as a wildcard (any run of characters), e.g. `friction:*`.
// The host filters too, but a view can hold several subscriptions on one window, so
// the kit re-matches each frame locally to route it to the right handler(s).
function topicMatches(pattern, name) {
  if (typeof name !== "string" || typeof pattern !== "string") return false;
  if (pattern === name) return true;
  if (!pattern.includes("*")) return false;
  const rx = new RegExp("^" + pattern.split("*").map(escapeRegex).join(".*") + "$");
  return rx.test(name);
}

function seqKey() {
  return "protoagent:seq:" + viewKey();
}

function readSeq() {
  try {
    const raw = sessionStorage.getItem(seqKey());
    if (raw == null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch (_) {
    return null; // no sessionStorage (top-level node, private mode) — no high-water mark
  }
}

function recordSeq(seq) {
  if (typeof seq !== "number" || !Number.isFinite(seq)) return;
  try {
    const cur = readSeq();
    if (cur == null || seq > cur) sessionStorage.setItem(seqKey(), String(seq));
  } catch (_) {
    /* no sessionStorage — skip the high-water mark, resubscribe replays */
  }
}

function safeCall(fn, arg) {
  try {
    fn(arg);
  } catch (_) {
    /* a listener throwing must not break bus dispatch */
  }
}

function handleEventFrame(d) {
  recordSeq(d.seq); // advance the per-view high-water mark before any filtering
  for (const tap of eventTaps) safeCall(tap, d); // raw taps see EVERY frame…
  if (d.source && d.source === SELF) return; // …but subscribers never get own-echoes
  const event = { name: d.name, data: d.data, seq: d.seq };
  for (const sub of subscriptions) {
    for (const p of sub.pats) {
      if (topicMatches(p, d.name)) {
        safeCall(sub.handler, event);
        break; // one delivery per subscription even if several patterns match
      }
    }
  }
}

function handleStateResponse(d) {
  const finish = d && d.requestId != null ? pendingState.get(d.requestId) : null;
  if (finish) finish(d.state);
}

/** Subscribe to one or more topic patterns (string or string[], `*` wildcard). The
 *  host forwards matching bus frames as `protoagent:event`; `handler({ name, data, seq })`
 *  runs for each, minus this view's own publishes. On a remount the kit resubscribes
 *  with the stored `seq` high-water mark as `since` (unless you pass an explicit one),
 *  so the host replays only what this view hasn't seen. `background: true` asks the host
 *  to keep forwarding while the view is hidden. Returns an unsubscribe function. */
export function subscribe(patterns, handler, { since, background } = {}) {
  ensureListening();
  const pats = (Array.isArray(patterns) ? patterns : [patterns]).filter((p) => typeof p === "string");
  const sub = { id: SELF + ":s" + ++busSeq, pats, handler };
  if (typeof handler === "function") subscriptions.add(sub);
  const effectiveSince = since != null ? since : readSeq();
  const msg = { type: "protoagent:subscribe", id: sub.id, patterns: pats };
  if (effectiveSince != null) msg.since = effectiveSince;
  if (background) msg.background = true;
  postToParent(msg);
  return function unsubscribe() {
    subscriptions.delete(sub);
    postToParent({ type: "protoagent:unsubscribe", id: sub.id });
  };
}

/** Publish `data` on a bus topic. The topic is qualified with this plugin's id unless
 *  it is already prefixed (mirrors the host registry, #4801). With `coalesceMs` set,
 *  only the last publish to a given topic within that window is actually sent (trailing
 *  edge) — handy for high-rate state. The frame is stamped with this view's `source`
 *  so subscribe can filter the host's echo of it back to us. */
export function publish(name, data, { coalesceMs } = {}) {
  const topic = qualifyTopic(name);
  const msg = { type: "protoagent:publish", name: topic, data, source: SELF };
  if (coalesceMs > 0) {
    const prev = coalesceTimers.get(topic);
    if (prev) clearTimeout(prev);
    coalesceTimers.set(
      topic,
      setTimeout(() => {
        coalesceTimers.delete(topic);
        postToParent(msg);
      }, coalesceMs),
    );
    return;
  }
  postToParent(msg);
}

/** Raw tap on every forwarded bus frame (`{ type, seq, name, data, source }`),
 *  including this view's own publish echoes — a low-level escape hatch beneath
 *  `subscribe`. Returns a function that removes the tap. */
export function onEvent(handler) {
  ensureListening();
  if (typeof handler !== "function") return () => {};
  eventTaps.add(handler);
  return () => eventTaps.delete(handler);
}

function requestState(type, extra, timeoutMs) {
  ensureListening();
  if (!embedded()) return Promise.resolve(undefined); // no host to ask
  const requestId = SELF + ":r" + ++busSeq;
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      pendingState.delete(requestId);
      resolve(value);
    };
    pendingState.set(requestId, finish);
    try {
      window.parent.postMessage({ type, key: viewKey(), requestId, ...extra }, parentOrigin());
    } catch (_) {
      /* detached parent — the timeout below still resolves */
    }
    setTimeout(() => finish(undefined), timeoutMs); // a host that never answers → undefined
  });
}

/** Read this view's host-kept state (keyed per view). Needs a host that supports
 *  `protoagent:state:get`; resolves to `undefined` (without throwing) on a host that
 *  doesn't answer or when not embedded. */
export function getState({ timeoutMs = STATE_WAIT_MS } = {}) {
  return requestState("protoagent:state:get", {}, timeoutMs);
}

/** Persist this view's host-kept state (keyed per view). Needs a host that supports
 *  `protoagent:state:set`; resolves to `undefined` (without throwing) on a host that
 *  doesn't answer or when not embedded. */
export function setState(state, { timeoutMs = STATE_WAIT_MS } = {}) {
  return requestState("protoagent:state:set", { state }, timeoutMs);
}

// Side-effect global, set when this module loads — handy for devtools poking. NOT a
// classic-`<script src>` path: the top-level `export`s above make this an ES module,
// so a non-module script tag fails to parse and never reaches this line. Consume the
// kit via dynamic `import()` (see the header).
if (typeof window !== "undefined") {
  window.protoPluginView = {
    initPluginView,
    getToken,
    whenReady,
    apiFetch,
    apiUrl,
    subscribe,
    publish,
    onEvent,
    getState,
    setState,
  };
}
