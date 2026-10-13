// Exercise the public commands view with the real registry and a controlled remote
// provider. Node fake timers pin the debounce; promises control response ordering.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { Window } from "happy-dom";

const window = new Window({ url: "https://ds.test/" });
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
for (const key of ["HTMLElement", "Node", "Event", "KeyboardEvent"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/command-provider.bundle.mjs");
mkdirSync(dirname(outfile), { recursive: true });
buildSync({
  stdin: {
    contents: 'export { createPaletteRegistry, commandsView } from "./command-palette";',
    resolveDir: srcDir,
    loader: "ts",
  },
  bundle: true, packages: "external", format: "esm", jsx: "automatic", outfile,
});
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { createPaletteRegistry, commandsView } = await import(outfile);

async function mount(t, commands) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const requests = [];
  const registry = createPaletteRegistry({
    commands,
    providers: [{
      id: "remote",
      getCommands: (q, { signal }) => new Promise((resolve) => requests.push({ q, signal, resolve })),
    }],
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
    container.remove();
    t.mock.timers.reset();
  });
  await act(async () => root.render(commandsView({ registry }).render({
    enter() {}, back() {}, close() {}, props: undefined,
  })));
  const input = container.querySelector('[role="combobox"]');
  return {
    requests,
    rows: () => [...container.querySelectorAll('[role="option"]')].map((el) => el.textContent),
    selected: () => container.querySelector('[aria-selected="true"]')?.textContent,
    loading: () => !!container.querySelector('[aria-label="Searching…"]'),
    query: async (q) => act(async () => {
      // Native setter bypasses React's value tracker, just like a user edit.
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, q);
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    }),
    press: async (key) => act(async () => input.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true }))),
    tick: async (ms) => act(async () => t.mock.timers.tick(ms)),
    settle: async (request, rows) => act(async () => request.resolve(rows)),
  };
}

for (const check of ["visibility", "execution"]) {
  test(`query changes immediately invalidate provider ${check}, while static and fresh remote commands remain runnable`, async (t) => {
    const ran = [];
    const cmd = (id, label) => ({ id, label, run: () => ran.push(id) });
    const ui = await mount(t, [cmd("static", "beta local")]);
    await ui.query("alpha");
    await ui.tick(119);
    assert.equal(ui.requests.length, 0);
    await ui.tick(1);
    const a = ui.requests[0];
    assert.equal(a.q, "alpha");
    // Remote result labels intentionally do not contain the query.
    await ui.settle(a, [cmd("a", "Remote document")]);
    assert.deepEqual(ui.rows(), ["Remote document"]);

    await ui.query("beta");
    assert.equal(a.signal.aborted, true);
    assert.equal(ui.requests.length, 1, "B debounce has not fired");
    if (check === "visibility") assert.deepEqual(ui.rows(), ["beta local"], "A must disappear before B debounce");
    // ArrowUp would select stale A if it remained appended after the static row.
    await ui.press("ArrowUp");
    await ui.press("Enter");
    assert.deepEqual(ran, ["static"], "Enter must never execute A for query B");

    await ui.tick(120);
    assert.equal(ui.requests[1].q, "beta");
    assert.equal(ui.loading(), true);
    await ui.press("Enter");
    assert.deepEqual(ran, ["static", "static"], "static match runs during pending provider request");
    await ui.settle(ui.requests[1], [cmd("b1", "First remote hit"), cmd("b2", "Second remote hit")]);
    assert.deepEqual(ui.rows(), ["beta local", "First remote hit", "Second remote hit"]);
    await ui.press("ArrowDown");
    await ui.press("Enter");
    assert.deepEqual(ran, ["static", "static", "b1"]);
  });
}

test("query changes reset an arrowed selection even when the row count is unchanged", async (t) => {
  const ran = [];
  const ui = await mount(t, [
    { id: "first", label: "shared first", run: () => ran.push("first") },
    { id: "second", label: "shared second", run: () => ran.push("second") },
  ]);
  await ui.query("sha");
  await ui.press("ArrowDown");
  assert.equal(ui.selected(), "shared second");
  await ui.query("shared");
  assert.equal(ui.rows().length, 2);
  assert.equal(ui.selected(), "shared first");
  await ui.press("Enter");
  assert.deepEqual(ran, ["first"]);
});
