// The no-build handshake snippet in docs/how-to/build-a-plugin-view.md is meant to be
// pasted verbatim, so it must enforce the same host-message guard as plugin-kit.js's
// fromHost(): only window.parent, only the page's own origin or a console origin, and
// never an opaque "null" origin — not even when the page's own origin is also "null".
// This runs the snippet itself (extracted from the markdown) against a fake window so
// the doc can't silently drift from the kit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = dirname(fileURLToPath(import.meta.url));
const docPath = resolve(__dirname, "../../../../docs/how-to/build-a-plugin-view.md");

function snippetSource() {
  const md = readFileSync(docPath, "utf8");
  const blocks = [...md.matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1]);
  const block = blocks.find((b) => b.includes('addEventListener("message"') && b.includes("protoagent:init"));
  assert.ok(block, "the no-build handshake snippet is present in the doc");
  const js = block.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(js, "the snippet is a single inline <script>");
  // Expose the snippet's TOKEN binding to the test.
  return `${js[1]}\n;globalThis.__token = () => TOKEN;`;
}

function runSnippet({ origin }) {
  let listener = null;
  const set = [];
  const parent = {};
  const ctx = {
    location: { origin },
    document: { documentElement: { style: { setProperty: (k, v) => set.push([k, v]) } } },
    addEventListener: (type, fn) => {
      if (type === "message") listener = fn;
    },
  };
  ctx.window = { parent };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(snippetSource(), ctx);
  assert.equal(typeof listener, "function", "the snippet registers a message listener");
  const post = (data, { source = parent, from }) => listener({ source, origin: from, data });
  return { post, parent, set, token: () => ctx.__token() };
}

const init = { type: "protoagent:init", token: "tok", theme: { brand: "#123456" } };

test("doc snippet: an opaque (\"null\") page origin with a \"null\" parent origin fails closed", () => {
  const v = runSnippet({ origin: "null" });
  v.post(init, { from: "null" });
  assert.equal(v.token(), null);
  assert.deepEqual(v.set, []);
});

test("doc snippet: a message from a window other than window.parent is ignored", () => {
  const v = runSnippet({ origin: "http://agent.test" });
  v.post(init, { source: {}, from: "http://agent.test" });
  assert.equal(v.token(), null);
  assert.deepEqual(v.set, []);
});

test("doc snippet: window.parent on a foreign origin is ignored", () => {
  const v = runSnippet({ origin: "http://agent.test" });
  v.post(init, { from: "https://evil.example" });
  assert.equal(v.token(), null);
  assert.deepEqual(v.set, []);
});

test("doc snippet: a same-origin parent and the desktop console origin are accepted", () => {
  const same = runSnippet({ origin: "http://agent.test" });
  same.post(init, { from: "http://agent.test" });
  assert.equal(same.token(), "tok");
  assert.deepEqual(same.set, [["--pl-color-accent", "#123456"]]);

  const desktop = runSnippet({ origin: "http://127.0.0.1:7777" });
  desktop.post(init, { from: "tauri://localhost" });
  assert.equal(desktop.token(), "tok");
});
