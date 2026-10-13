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
Object.defineProperty(globalThis, "navigator", {value: window.navigator, configurable:true});
for (const key of ["HTMLElement", "Event", "MouseEvent", "KeyboardEvent"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = resolve(srcDir, "../node_modules/.cache/pl-ui-tests/radiocard-action.bundle.mjs");
mkdirSync(dirname(outfile), { recursive:true });
buildSync({entryPoints:[resolve(srcDir,"forms.tsx")], bundle:true, packages:"external", format:"esm", jsx:"automatic", outfile});
const {createElement:h, act, useState} = await import("react");
const {createRoot} = await import("react-dom/client");
const {renderToStaticMarkup} = await import("react-dom/server");
const {RadioCard, RadioCardGroup} = await import(outfile);

const plain = () => h(RadioCardGroup, {name:"plans",value:"pro",disabled:true},
  h(RadioCard,{value:"pro",title:"Pro",blurb:"More tools",icon:h("span",null,"Icon"),className:"custom"}));

// Captured from unmodified main before adding the action prop.
const LEGACY_MARKUP = "<div class=\"pl-radiocard-group\" role=\"radiogroup\" style=\"--pl-radiocard-min:200px\"><label class=\"pl-radiocard pl-radiocard--selected pl-radiocard--disabled custom\"><input type=\"radio\" class=\"pl-radiocard__input\" disabled=\"\" name=\"plans\" checked=\"\" value=\"pro\"/><span class=\"pl-radiocard__icon\"><span>Icon</span></span><span class=\"pl-radiocard__title\">Pro</span><span class=\"pl-radiocard__blurb\">More tools</span></label></div>";
test("no-action markup is byte-for-byte unchanged", () => {
  assert.equal(renderToStaticMarkup(plain()), LEGACY_MARKUP);
});

async function mount(t, {disabled=false, groupDisabled=false} = {}) {
  const changes = [], actions = [];
  function App() {
    const [value,setValue] = useState("basic");
    return h(RadioCardGroup, {name:"plans", value, disabled:groupDisabled, onValueChange:(next)=>{changes.push(next);setValue(next)}},
      h(RadioCard,{value:"basic",title:"Basic",blurb:"Core tools"}),
      h(RadioCard,{value:"pro",title:"Pro",blurb:"More tools",disabled,
        action:h("button",{type:"button",onClick:()=>actions.push("preview")},"What's included →")}));
  }
  const container=document.createElement("div");document.body.appendChild(container);
  const root=createRoot(container);
  t.after(async()=>{await act(async()=>root.unmount());container.remove()});
  await act(async()=>root.render(h(App)));
  return {container,changes,actions};
}
async function click(el) { assert.ok(el); await act(async()=>el.click()); }

test("action is a sibling of the label and does not change selection",async(t)=>{
  const {container,changes,actions}=await mount(t);
  const card=container.querySelector('.pl-radiocard--with-action');
  assert.ok(card);
  assert.equal(card.tagName,"DIV");
  const label=card.querySelector('label');
  const action=card.querySelector('button');
  assert.equal(label.contains(action),false);
  assert.equal(action.parentElement.parentElement===card,true);
  await click(action);
  assert.deepEqual(actions,["preview"]);
  assert.deepEqual(changes,[]);
  assert.equal(card.querySelector('input').checked,false);
  await click(label);
  assert.deepEqual(changes,["pro"]);
  assert.equal(card.querySelector('input').checked,true);
  assert.equal(card.classList.contains('pl-radiocard--selected'),true);
});

test("the radio's native label excludes action text",async(t)=>{
  const {container}=await mount(t);
  const radio=container.querySelector('input[value="pro"]');
  assert.equal(radio.labels.length,1);
  assert.equal(radio.labels[0].textContent,"ProMore tools");
  assert.equal(radio.hasAttribute('aria-label'),false);
  assert.equal(radio.hasAttribute('aria-labelledby'),false);
  assert.equal(radio.labels[0].querySelector('button'),null);
});

for(const props of [{disabled:true},{groupDisabled:true}]) {
  test(`disabled classes and radio state apply to action wrapper (${Object.keys(props)[0]})`,async(t)=>{
    const {container,changes}=await mount(t,props);
    const card=container.querySelector('.pl-radiocard--with-action');
    assert.ok(card);
    assert.equal(card.classList.contains('pl-radiocard--disabled'),true);
    assert.equal(card.querySelector('input').disabled,true);
    await click(card.querySelector('label'));
    assert.deepEqual(changes,[]);
  });
}
