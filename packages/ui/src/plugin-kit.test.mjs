// plugin-kit.js: the bearer handshake contract. A plugin view's FIRST request used to
// race the console's `protoagent:init` post (which lands after the page's scripts run)
// and go out unauthenticated — 401 on every token-gated host. apiFetch now awaits the
// handshake, bounded, when embedded. Pure node:test: a minimal fake window/document,
// fetch captured, the console simulated by invoking the kit's `message` listener.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// A Map-backed sessionStorage stub. Pass one into two fakeDom() calls to persist it
// across a simulated remount (a fresh module instance, same session storage).
function makeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
  };
}

// The agent origin that serves both the console and its plugin views.
const ORIGIN = "http://agent.test";

// `origin` is the page's own origin; `parentLocation` (optional) is the parent's
// `location` as the view sees it — omitted, reading its origin throws (cross-origin).
function fakeDom({ embedded, storage, pathname = "/plugins/friction/view", origin = ORIGIN, parentLocation } = {}) {
  const listeners = new Map();
  const parentPosts = [];
  const targetOrigins = [];
  const win = {
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
  };
  if (embedded) {
    win.parent = {
      postMessage: (m, targetOrigin) => {
        parentPosts.push(m);
        targetOrigins.push(targetOrigin);
      },
    };
    Object.defineProperty(win.parent, "location", {
      get() {
        if (parentLocation === undefined) throw new Error("SecurityError: cross-origin frame");
        return parentLocation;
      },
    });
  } else {
    win.parent = win;
  }
  globalThis.window = win;
  const themeSets = [];
  globalThis.document = {
    documentElement: { style: { setProperty: (k, v) => void themeSets.push([k, v]) } },
  };
  globalThis.location = { pathname, origin };
  globalThis.sessionStorage = storage || makeStorage();
  const fetches = [];
  globalThis.fetch = async (url, init) => {
    fetches.push({ url, auth: init.headers.get("Authorization") });
    return { ok: true };
  };
  // The console is the host frame: its posts arrive with `source === window.parent`.
  // and the console is same-origin with the view it frames.
  const consolePosts = (data) => listeners.get("message")({ data, source: win.parent, origin });
  // Any OTHER window (a sibling iframe, a popup) posting the same protocol frames.
  const otherWindow = { postMessage() {} };
  const strangerPosts = (data, from = origin) => listeners.get("message")({ data, source: otherWindow, origin: from });
  // The parent window itself, but serving a different origin (a foreign page framing the view).
  const foreignParentPosts = (data, origin = "https://evil.test") =>
    listeners.get("message")({ data, source: win.parent, origin });
  const posts = (type) => parentPosts.filter((m) => m.type === type);
  return { fetches, parentPosts, targetOrigins, posts, consolePosts, strangerPosts, foreignParentPosts, themeSets };
}

// A fresh module instance per test (module state: token, handshakeDone, listening).
let n = 0;
async function freshKit() {
  return import(`./plugin-kit.js?case=${n++}`);
}

beforeEach(() => {
  delete globalThis.window;
});

test("embedded: apiFetch waits for protoagent:init and then carries the bearer", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  assert.deepEqual(dom.parentPosts, [{ type: "protoagent:ready" }]);

  const pending = kit.apiFetch("/api/friction"); // fired from "module scope" — before init
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(dom.fetches.length, 0, "must not fetch before the handshake");

  dom.consolePosts({ type: "protoagent:init", token: "tok-123", theme: {} });
  await pending;
  assert.deepEqual(dom.fetches, [
    { url: "/api/friction", auth: "Bearer tok-123" },
  ]);
  assert.equal(kit.getToken(), "tok-123");
});

test("embedded, open-mode host: a null-token init still releases the request (no Authorization)", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  const pending = kit.apiFetch("/api/friction");
  dom.consolePosts({ type: "protoagent:init", token: null, theme: {} });
  await pending;
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: null }]);
});

test("embedded, console never posts: the wait is bounded and the request still goes out", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  const t0 = Date.now();
  const tok = await kit.whenReady(60);
  assert.equal(tok, null);
  assert.ok(Date.now() - t0 >= 50, "waited for the bound");
  // apiFetch itself uses the default bound; prove it does not hang by racing a later init.
  const pending = kit.apiFetch("/api/friction");
  dom.consolePosts({ type: "protoagent:init", token: "late", theme: {} });
  await pending;
  assert.equal(dom.fetches[0].auth, "Bearer late");
});

test("apiFetch without initPluginView still registers the listener and pings ready", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const pending = kit.apiFetch("/api/plugins/x/status");
  assert.deepEqual(dom.parentPosts, [{ type: "protoagent:ready" }]);
  dom.consolePosts({ type: "protoagent:init", token: "t", theme: {} });
  await pending;
  assert.equal(dom.fetches[0].auth, "Bearer t");
});

test("top-level page (not embedded): apiFetch does not wait at all", async () => {
  const dom = fakeDom({ embedded: false });
  const kit = await freshKit();
  kit.initPluginView();
  await kit.apiFetch("/api/friction");
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: null }]);
  assert.deepEqual(dom.parentPosts, []);
});

test("after the handshake, later calls resolve immediately and still prefix the slug base", async () => {
  const dom = fakeDom({ embedded: true, pathname: "/agents/proto/plugins/friction/view" });
  const kit = await freshKit();
  kit.initPluginView();
  dom.consolePosts({ type: "protoagent:init", token: "tok", theme: {} });
  await kit.apiFetch("/api/friction");
  assert.deepEqual(dom.fetches, [
    { url: "/agents/proto/api/friction", auth: "Bearer tok" },
  ]);
});

// --- event bus bridge (protoAgent#4805) -------------------------------------

test("publish qualifies the topic with the plugin id only when the prefix is missing", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.publish("updated", { n: 1 }); // bare → prefixed
  kit.publish("friction:ready", { n: 2 }); // already prefixed → unchanged
  const names = dom.posts("protoagent:publish").map((m) => m.name);
  assert.deepEqual(names, ["friction:updated", "friction:ready"]);
});

test("publish coalesces to a single trailing send within coalesceMs", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.publish("tick", { n: 1 }, { coalesceMs: 30 });
  kit.publish("tick", { n: 2 }, { coalesceMs: 30 });
  kit.publish("tick", { n: 3 }, { coalesceMs: 30 });
  assert.equal(dom.posts("protoagent:publish").length, 0, "nothing sent during the window");
  await new Promise((r) => setTimeout(r, 60));
  const sent = dom.posts("protoagent:publish");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].name, "friction:tick");
  assert.deepEqual(sent[0].data, { n: 3 });
});

test("subscribe delivers matching frames, filters own-publish echoes, and ignores non-matches", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const got = [];
  kit.subscribe("friction:*", (ev) => got.push(ev));
  kit.publish("updated", { n: 1 });
  const pub = dom.posts("protoagent:publish")[0];

  // The host echoes our own publish back carrying our source — must be dropped.
  dom.consolePosts({ type: "protoagent:event", seq: 1, name: "friction:updated", data: { n: 1 }, source: pub.source });
  // A frame from another view — must be delivered.
  dom.consolePosts({ type: "protoagent:event", seq: 2, name: "friction:updated", data: { n: 2 }, source: "other-view" });
  // A topic outside the pattern — must be ignored.
  dom.consolePosts({ type: "protoagent:event", seq: 3, name: "other:thing", data: {}, source: "other-view" });

  assert.deepEqual(got, [{ name: "friction:updated", data: { n: 2 }, seq: 2 }]);
});

test("unsubscribe stops delivery and notifies the host", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const got = [];
  const off = kit.subscribe("friction:*", (ev) => got.push(ev));
  const subId = dom.posts("protoagent:subscribe")[0].id;
  dom.consolePosts({ type: "protoagent:event", seq: 1, name: "friction:a", data: {}, source: "h" });
  off();
  dom.consolePosts({ type: "protoagent:event", seq: 2, name: "friction:a", data: {}, source: "h" });
  assert.equal(got.length, 1, "no delivery after unsubscribe");
  assert.deepEqual(dom.posts("protoagent:unsubscribe"), [{ type: "protoagent:unsubscribe", id: subId }]);
});

test("onEvent is a raw tap that sees every frame, including own-publish echoes", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const frames = [];
  kit.onEvent((f) => frames.push(f.name));
  kit.publish("x", { a: 1 });
  const pub = dom.posts("protoagent:publish")[0];
  dom.consolePosts({ type: "protoagent:event", seq: 1, name: "friction:x", data: { a: 1 }, source: pub.source });
  dom.consolePosts({ type: "protoagent:event", seq: 2, name: "friction:y", data: {}, source: "h" });
  assert.deepEqual(frames, ["friction:x", "friction:y"]);
});

test("subscribe persists the seq high-water mark and resubscribes with since after a remount", async () => {
  const storage = makeStorage();
  // First mount: no since yet; see events up to seq 3 (out of order, highest wins).
  {
    const dom = fakeDom({ embedded: true, storage });
    const kit = await freshKit();
    kit.subscribe("friction:*", () => {});
    assert.equal(dom.posts("protoagent:subscribe")[0].since, undefined, "nothing seen yet → no since");
    dom.consolePosts({ type: "protoagent:event", seq: 1, name: "friction:a", data: {}, source: "h" });
    dom.consolePosts({ type: "protoagent:event", seq: 3, name: "friction:b", data: {}, source: "h" });
    dom.consolePosts({ type: "protoagent:event", seq: 2, name: "friction:c", data: {}, source: "h" });
  }
  // Remount: a fresh module instance against the same session storage.
  {
    const dom = fakeDom({ embedded: true, storage });
    const kit = await freshKit();
    kit.subscribe("friction:*", () => {});
    assert.equal(dom.posts("protoagent:subscribe")[0].since, 3, "resubscribes past what it already saw");
  }
});

test("an explicit since overrides the stored high-water mark", async () => {
  const storage = makeStorage();
  storage.setItem("protoagent:seq:/plugins/friction/view", "9");
  const dom = fakeDom({ embedded: true, storage });
  const kit = await freshKit();
  kit.subscribe("friction:*", () => {}, { since: 0, background: true });
  const sub = dom.posts("protoagent:subscribe")[0];
  assert.equal(sub.since, 0);
  assert.equal(sub.background, true);
});

test("getState and setState fall back to undefined when the host does not answer", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  assert.equal(await kit.getState({ timeoutMs: 20 }), undefined);
  assert.equal(await kit.setState({ a: 1 }, { timeoutMs: 20 }), undefined);
});

test("getState/setState resolve with the host's answer, keyed per view", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const pending = kit.getState({ timeoutMs: 1000 });
  const req = dom.posts("protoagent:state:get")[0];
  assert.equal(req.key, "/plugins/friction/view");
  assert.ok(req.requestId, "carries a requestId to match the answer");
  dom.consolePosts({ type: "protoagent:state", requestId: req.requestId, state: { count: 7 } });
  assert.deepEqual(await pending, { count: 7 });

  const setPending = kit.setState({ count: 8 }, { timeoutMs: 1000 });
  const setReq = dom.posts("protoagent:state:set")[0];
  assert.deepEqual(setReq.state, { count: 8 });
  dom.consolePosts({ type: "protoagent:state", requestId: setReq.requestId });
  assert.equal(await setPending, undefined);
});

test("getState/setState on a top-level page (no host) resolve to undefined without posting", async () => {
  const dom = fakeDom({ embedded: false });
  const kit = await freshKit();
  assert.equal(await kit.getState(), undefined);
  assert.equal(await kit.setState({ a: 1 }), undefined);
  assert.deepEqual(dom.parentPosts, []);
});

// --- message source check: only the host frame (window.parent) is trusted -----

test("embedded: protoagent:* frames from another window are ignored", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const events = [];
  kit.initPluginView();
  kit.onEvent((ev) => events.push(ev));

  dom.strangerPosts({ type: "protoagent:init", token: "evil", theme: { bg: "#f00" } });
  dom.strangerPosts({ type: "protoagent:theme", theme: { "--pl-color-bg": "#f00" } });
  dom.strangerPosts({ type: "protoagent:event", seq: 1, name: "friction:x", data: {}, source: "evil" });
  assert.equal(kit.getToken(), null, "token unchanged");
  assert.deepEqual(dom.themeSets, [], "theme unchanged");
  assert.deepEqual(events, [], "no bus event routed");

  // The handshake is not completed: the wait runs to its bound.
  const t0 = Date.now();
  assert.equal(await kit.whenReady(60), null);
  assert.ok(Date.now() - t0 >= 50, "still waited for the real host");

  // A pending state request is not answered by the stranger.
  const pending = kit.getState({ timeoutMs: 60 });
  const req = dom.posts("protoagent:state:get")[0];
  dom.strangerPosts({ type: "protoagent:state", requestId: req.requestId, state: { evil: true } });
  assert.equal(await pending, undefined, "falls back as if the host never answered");

  // A request after the (failed) wait carries no forged bearer.
  await kit.apiFetch("/api/friction");
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: null }]);
});

test("embedded: a stranger cannot overwrite the host's bearer", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  dom.consolePosts({ type: "protoagent:init", token: "real", theme: {} });
  dom.strangerPosts({ type: "protoagent:init", token: "evil", theme: {} });
  await kit.apiFetch("/api/friction");
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: "Bearer real" }]);
});

test("embedded: init, theme, event and state from window.parent all still work", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const events = [];
  kit.initPluginView();
  kit.onEvent((ev) => events.push(ev));

  const fetched = kit.apiFetch("/api/friction");
  dom.consolePosts({ type: "protoagent:init", token: "tok", theme: { bg: "#111" } });
  await fetched;
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: "Bearer tok" }]);
  assert.deepEqual(dom.themeSets, [["--pl-color-bg", "#111"]]);

  dom.consolePosts({ type: "protoagent:theme", theme: { fg: "#eee" } });
  assert.deepEqual(dom.themeSets.at(-1), ["--pl-color-fg", "#eee"]);

  dom.consolePosts({ type: "protoagent:event", seq: 1, name: "friction:x", data: { a: 1 }, source: "h" });
  assert.equal(events.length, 1);

  const pending = kit.getState({ timeoutMs: 1000 });
  const req = dom.posts("protoagent:state:get")[0];
  dom.consolePosts({ type: "protoagent:state", requestId: req.requestId, state: { count: 1 } });
  assert.deepEqual(await pending, { count: 1 });
});

test("top-level page: another window is ignored and apiFetch does not wait", async () => {
  const dom = fakeDom({ embedded: false });
  const kit = await freshKit();
  kit.initPluginView();
  dom.strangerPosts({ type: "protoagent:init", token: "evil", theme: { bg: "#f00" } });
  assert.equal(kit.getToken(), null);
  assert.deepEqual(dom.themeSets, []);
  const t0 = Date.now();
  await kit.apiFetch("/api/friction");
  assert.ok(Date.now() - t0 < 500, "no handshake wait on a top-level page");
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: null }]);

  // The page's own posts (source === window === window.parent) are still accepted.
  dom.consolePosts({ type: "protoagent:init", token: "self", theme: {} });
  assert.equal(kit.getToken(), "self");
});

// --- origin check: the host frame must be same-origin or a known console origin ----

test("embedded: window.parent on a foreign origin is ignored (init, theme, event, state)", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  const events = [];
  kit.initPluginView();
  kit.onEvent((ev) => events.push(ev));

  for (const origin of ["https://evil.test", "null", undefined]) {
    dom.foreignParentPosts({ type: "protoagent:init", token: "evil", theme: { bg: "#f00" } }, origin);
    dom.foreignParentPosts({ type: "protoagent:theme", theme: { fg: "#f00" } }, origin);
    dom.foreignParentPosts({ type: "protoagent:event", seq: 1, name: "friction:x", data: {}, source: "e" }, origin);
  }
  assert.equal(kit.getToken(), null);
  assert.deepEqual(dom.themeSets, []);
  assert.deepEqual(events, []);

  const pending = kit.getState({ timeoutMs: 60 });
  const req = dom.posts("protoagent:state:get")[0];
  dom.foreignParentPosts({ type: "protoagent:state", requestId: req.requestId, state: { evil: true } });
  assert.equal(await pending, undefined);

  await kit.apiFetch("/api/friction", undefined); // waits out the bounded handshake
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: null }]);
});

test("an opaque (\"null\") page origin with a \"null\" parent origin fails closed", async () => {
  const dom = fakeDom({ embedded: true });
  globalThis.location.origin = "null";
  const kit = await freshKit();
  kit.initPluginView();
  dom.foreignParentPosts({ type: "protoagent:init", token: "t", theme: {} }, "null");
  assert.equal(kit.getToken(), null);
});

// The protoAgent desktop app: console on tauri://localhost (http://tauri.localhost on
// Windows), plugin pages on http://127.0.0.1:<port>; plus a local dev console.
const DESKTOP_PAGE = "http://127.0.0.1:7870";

for (const consoleOrigin of ["tauri://localhost", "http://tauri.localhost", "http://localhost:5173"]) {
  test(`desktop: a parent on ${consoleOrigin} completes the handshake`, async () => {
    const dom = fakeDom({ embedded: true, origin: DESKTOP_PAGE });
    const kit = await freshKit();
    kit.initPluginView();
    const pending = kit.apiFetch("/api/friction");
    dom.foreignParentPosts({ type: "protoagent:init", token: "desk", theme: { bg: "#111" } }, consoleOrigin);
    await pending;
    assert.equal(kit.getToken(), "desk");
    assert.deepEqual(dom.themeSets, [["--pl-color-bg", "#111"]]);
    assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: "Bearer desk" }]);
  });
}

test("desktop: a parent on https://evil.example is refused (no token, theme or state answer)", async () => {
  const dom = fakeDom({ embedded: true, origin: DESKTOP_PAGE });
  const kit = await freshKit();
  kit.initPluginView();
  dom.foreignParentPosts({ type: "protoagent:init", token: "evil", theme: { bg: "#f00" } }, "https://evil.example");
  dom.foreignParentPosts({ type: "protoagent:theme", theme: { fg: "#f00" } }, "https://evil.example");
  assert.equal(kit.getToken(), null);
  assert.deepEqual(dom.themeSets, []);

  const pending = kit.getState({ timeoutMs: 60 });
  const req = dom.posts("protoagent:state:get")[0];
  dom.foreignParentPosts({ type: "protoagent:state", requestId: req.requestId, state: { evil: true } }, "https://evil.example");
  assert.equal(await pending, undefined);
});

test("desktop: tauri://localhost from a window that is not the parent is refused", async () => {
  const dom = fakeDom({ embedded: true, origin: DESKTOP_PAGE });
  const kit = await freshKit();
  kit.initPluginView();
  dom.strangerPosts({ type: "protoagent:init", token: "evil", theme: { bg: "#f00" } }, "tauri://localhost");
  assert.equal(kit.getToken(), null);
  assert.deepEqual(dom.themeSets, []);
  const t0 = Date.now();
  assert.equal(await kit.whenReady(60), null);
  assert.ok(Date.now() - t0 >= 50, "handshake not completed");
});

// --- outbound targetOrigin: the parent's origin when readable, else "*" ------------

test("targetOrigin: a readable same-origin parent gets its origin on ready, posts and state requests", async () => {
  const dom = fakeDom({ embedded: true, parentLocation: { origin: ORIGIN } });
  const kit = await freshKit();
  kit.initPluginView(); // protoagent:ready
  kit.publish("x", {}); // postToParent
  const got = kit.getState({ timeoutMs: 20 });
  const set = kit.setState({ a: 1 }, { timeoutMs: 20 });
  await Promise.all([got, set]);
  assert.deepEqual(
    dom.parentPosts.map((m) => m.type),
    ["protoagent:ready", "protoagent:publish", "protoagent:state:get", "protoagent:state:set"],
  );
  assert.deepEqual(dom.targetOrigins, [ORIGIN, ORIGIN, ORIGIN, ORIGIN]);
});

test("targetOrigin: a cross-origin parent (location read throws) gets \"*\" and the handshake still works", async () => {
  const dom = fakeDom({ embedded: true, origin: DESKTOP_PAGE }); // no parentLocation → throws
  const kit = await freshKit();
  kit.initPluginView();
  kit.publish("x", {});
  const got = kit.getState({ timeoutMs: 20 });
  const set = kit.setState({ a: 1 }, { timeoutMs: 20 });
  await Promise.all([got, set]);
  assert.deepEqual(dom.targetOrigins, ["*", "*", "*", "*"]);

  const pending = kit.apiFetch("/api/friction");
  dom.foreignParentPosts({ type: "protoagent:init", token: "desk", theme: {} }, "tauri://localhost");
  await pending;
  assert.deepEqual(dom.fetches, [{ url: "/api/friction", auth: "Bearer desk" }]);
});

test("targetOrigin: a parent whose origin reads \"null\" gets \"*\"", async () => {
  const dom = fakeDom({ embedded: true, parentLocation: { origin: "null" } });
  const kit = await freshKit();
  kit.initPluginView();
  kit.publish("x", {});
  await kit.getState({ timeoutMs: 20 });
  await kit.setState({ a: 1 }, { timeoutMs: 20 });
  assert.deepEqual(dom.targetOrigins, ["*", "*", "*", "*"]);
});

// --- theme values: inert CSS only ----------------------------------------------

test("theme: curated colours and plain --pl-* passthrough still apply", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  dom.consolePosts({
    type: "protoagent:theme",
    theme: {
      bg: "#0b0b10",
      fg: "rgb(240 240 245 / 90%)",
      brand: "oklch(0.72 0.14 295)",
      border: "color-mix(in oklch, #fff 10%, transparent)",
      "--pl-font-sans": "'Inter', system-ui, sans-serif",
      "--pl-radius": "6px",
    },
  });
  assert.deepEqual(dom.themeSets, [
    ["--pl-color-bg", "#0b0b10"],
    ["--pl-color-fg", "rgb(240 240 245 / 90%)"],
    ["--pl-color-accent", "oklch(0.72 0.14 295)"],
    ["--pl-color-border", "color-mix(in oklch, #fff 10%, transparent)"],
    ["--pl-font-sans", "'Inter', system-ui, sans-serif"],
    ["--pl-radius", "6px"],
  ]);
});

test("theme: values that fetch or escape, and malformed --pl-* keys, are dropped", async () => {
  const dom = fakeDom({ embedded: true });
  const kit = await freshKit();
  kit.initPluginView();
  dom.consolePosts({
    type: "protoagent:theme",
    theme: {
      bg: "url(https://evil.test/beacon)",
      bgPanel: "image-set('https://evil.test/a.png' 1x)",
      fg: "red; background: url(//evil.test)",
      fgMuted: "u\\rl(//evil.test)",
      brand: "#fff}body{display:none",
      border: { toString: () => "#fff" },
      "--pl-color-bg": "src ( 'https://evil.test' )",
      "--pl-color-fg": "#" + "f".repeat(300),
      "--pl-x;color": "#fff",
      "--PL-bad": "#fff",
      toString: "#fff",
      __proto__: "#fff",
    },
  });
  assert.deepEqual(dom.themeSets, []);
});
