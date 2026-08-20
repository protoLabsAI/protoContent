// plugin-kit.js: the bearer handshake contract. A plugin view's FIRST request used to
// race the console's `protoagent:init` post (which lands after the page's scripts run)
// and go out unauthenticated — 401 on every token-gated host. apiFetch now awaits the
// handshake, bounded, when embedded. Pure node:test: a minimal fake window/document,
// fetch captured, the console simulated by invoking the kit's `message` listener.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

function fakeDom({ embedded }) {
  const listeners = new Map();
  const parentPosts = [];
  const win = {
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
  };
  win.parent = embedded ? { postMessage: (m) => parentPosts.push(m) } : win;
  globalThis.window = win;
  globalThis.document = { documentElement: { style: { setProperty() {} } } };
  globalThis.location = { pathname: "/plugins/friction/view" };
  const fetches = [];
  globalThis.fetch = async (url, init) => {
    fetches.push({ url, auth: init.headers.get("Authorization") });
    return { ok: true };
  };
  const consolePosts = (data) => listeners.get("message")({ data });
  return { fetches, parentPosts, consolePosts };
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
  const dom = fakeDom({ embedded: true });
  globalThis.location = { pathname: "/agents/proto/plugins/friction/view" };
  const kit = await freshKit();
  kit.initPluginView();
  dom.consolePosts({ type: "protoagent:init", token: "tok", theme: {} });
  await kit.apiFetch("/api/friction");
  assert.deepEqual(dom.fetches, [
    { url: "/agents/proto/api/friction", auth: "Bearer tok" },
  ]);
});
