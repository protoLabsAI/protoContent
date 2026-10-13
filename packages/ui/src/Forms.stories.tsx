import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Button } from "./primitives";
import { Checkbox, Combobox, DropdownSelect, Field, FormField, Input, Radio, RadioCard, RadioCardGroup, RadioGroup, SecretInput, Select, Switch, Textarea } from "./forms";

// Inline demo glyph — the DS is icon-agnostic, so stories don't pull an icon lib.
const Glyph = ({ d }: { d: string }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const cpuIcon = "M9 9h6v6H9zM4 9h2M4 15h2M18 9h2M18 15h2M9 4v2M15 4v2M9 18v2M15 18v2";
const botIcon = "M12 8V4M8 8h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM9 13h.01M15 13h.01";
const searchIcon = "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.6-3.6";

const meta: Meta = { title: "Components/Forms" };
export default meta;
type Story = StoryObj;

export const Inputs: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 360 }}>
      <Field label="Inline field (Field — owns its input)" value="streaming-router" />
      {/* FormField wraps an arbitrary control Field can't host (Select / datalist / etc.). */}
      <FormField label="Select (FormField)">
        <Select defaultValue="a2a">
          <option value="in-process">in-process</option>
          <option value="a2a">remote A2A</option>
          <option value="fn">function handler</option>
        </Select>
      </FormField>
      <FormField label="Textarea (FormField)" hint="A hint sits below the control.">
        <Textarea placeholder="System prompt…" />
      </FormField>
      {/* Leading-icon affix (the `icon` prop) — a search field. */}
      <Input icon={<Glyph d={searchIcon} />} type="search" placeholder="Search…" aria-label="Search" />
      {/* SecretInput — password + reveal toggle (click the eye). */}
      <SecretInput defaultValue="sk-live-9f2a…" placeholder="API key" aria-label="API key" />
      <Input placeholder="disabled" disabled />
    </div>
  ),
};

// ── Input clear affordance (onClear) ─────────────────────────────────────────
// Five stories exercising the real `Input` across its affix permutations: a bare
// field, a leading-icon field, a clearable field (trailing X), icon + clear
// together, and a disabled field whose clear button follows the disabled state.
export const InputBare: Story = {
  name: "Input — bare",
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <Input placeholder="Name" aria-label="Name" />
    </div>
  ),
};

export const InputIconOnly: Story = {
  name: "Input — icon only",
  render: () => (
    <div style={{ maxWidth: 360 }}>
      <Input icon={<Glyph d={searchIcon} />} type="search" placeholder="Search…" aria-label="Search" />
    </div>
  ),
};

export const InputClearable: Story = {
  name: "Input — clearable",
  render: () => {
    function Demo() {
      // onClear owns the reset — the trailing X empties the field.
      const [value, setValue] = useState("streaming-router");
      return (
        <div style={{ maxWidth: 360 }}>
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onClear={() => setValue("")}
            placeholder="Filter…"
            aria-label="Filter"
          />
        </div>
      );
    }
    return <Demo />;
  },
};

export const InputIconAndClear: Story = {
  name: "Input — icon + clear",
  render: () => {
    function Demo() {
      // Leading icon and trailing clear compose — both affix modifiers apply.
      const [value, setValue] = useState("claude-opus");
      return (
        <div style={{ maxWidth: 360 }}>
          <Input
            icon={<Glyph d={searchIcon} />}
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onClear={() => setValue("")}
            clearLabel="Clear search"
            placeholder="Search models…"
            aria-label="Search models"
          />
        </div>
      );
    }
    return <Demo />;
  },
};

export const InputDisabledWithClear: Story = {
  name: "Input — disabled + clear",
  render: () => (
    <div style={{ maxWidth: 360 }}>
      {/* The clear button follows the input's disabled state. */}
      <Input defaultValue="locked value" onClear={() => {}} disabled aria-label="Disabled clearable" />
    </div>
  ),
};

export const Comboboxes: Story = {
  render: () => {
    function Demo() {
      const models = ["protolabs/reasoning", "protolabs/fast", "claude-opus-4-8", "claude-sonnet-4-6"];
      const [model, setModel] = useState("protolabs/reasoning");
      const [custom, setCustom] = useState("");
      return (
        <div style={{ display: "grid", gap: 16, maxWidth: 360 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--pl-color-fg-muted)" }}>
              Combobox — pick a model or type any alias
            </span>
            <Combobox value={model} options={models} onValueChange={setModel} placeholder="type or pick a model" />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--pl-color-fg-muted)" }}>
              Free text stays valid (unlike Select)
            </span>
            <Combobox value={custom} options={models} onValueChange={setCustom} placeholder="anything goes" />
          </label>
        </div>
      );
    }
    return <Demo />;
  },
};

export const DropdownSelects: Story = {
  render: () => {
    function Demo() {
      const transports = [
        { value: "in-process", label: "in-process", icon: <Glyph d={cpuIcon} /> },
        { value: "a2a", label: "remote A2A", icon: <Glyph d={botIcon} /> },
        { value: "fn", label: "function handler", icon: <Glyph d={cpuIcon} /> },
        { value: "managed", label: "managed (disabled)", disabled: true },
      ];
      const [transport, setTransport] = useState("a2a");
      return (
        <div style={{ display: "grid", gap: 16, maxWidth: 360 }}>
          {/* Themed option list (vs. the OS-drawn native Select menu above). */}
          <FormField label="DropdownSelect — themed option list" hint="The open menu follows --pl-* in any theme.">
            <DropdownSelect value={transport} onValueChange={setTransport} options={transports} />
          </FormField>
          <FormField label="Empty (placeholder)">
            <DropdownSelect options={transports} placeholder="Pick a transport…" onValueChange={() => {}} />
          </FormField>
          <DropdownSelect options={transports} value="a2a" disabled aria-label="Disabled transport" />
        </div>
      );
    }
    return <Demo />;
  },
};

export const Toggles: Story = {
  render: () => {
    function Demo() {
      const [stream, setStream] = useState(true);
      const [trace, setTrace] = useState(false);
      const [a, setA] = useState(true);
      const [b, setB] = useState(false);
      return (
        <div style={{ display: "grid", gap: 16 }}>
          <Switch checked={stream} onCheckedChange={setStream} label="Stream responses" />
          <Switch checked={trace} onCheckedChange={setTrace} label="Verbose tracing" />
          <Switch checked={false} disabled label="Locked (disabled)" />
          <Checkbox checked={a} onCheckedChange={setA} label="Capture corpus pair" />
          <Checkbox checked={b} onCheckedChange={setB} label="Pin to latest model" />
          <Checkbox checked disabled label="Required (disabled)" />
        </div>
      );
    }
    return <Demo />;
  },
};

export const Radios: Story = {
  render: () => {
    function Demo() {
      const [transport, setTransport] = useState("a2a");
      return (
        <RadioGroup value={transport} onValueChange={setTransport} name="transport">
          <Radio value="in-process" label="In-process" />
          <Radio value="a2a" label="Remote A2A" />
          <Radio value="fn" label="Function handler" />
          <Radio value="managed" label="Managed (disabled)" disabled />
        </RadioGroup>
      );
    }
    return <Demo />;
  },
};

export const RadioCards: Story = {
  render: () => {
    function Demo() {
      const [runtime, setRuntime] = useState("native");
      const [preview, setPreview] = useState("");
      return (
        <div style={{ display: "grid", gap: 16, maxWidth: 460 }}>
          {/* Plain title + blurb (a 2-up choice). */}
          <RadioCardGroup value={runtime} onValueChange={setRuntime} name="runtime">
            <RadioCard value="native" title="Native model" blurb="Run turns on an OpenAI-compatible gateway." />
            <RadioCard value="acp" title="Coding agent (ACP)" blurb="Hand each turn to a CLI coding agent." />
          </RadioCardGroup>
          {/* Icon-led tiles in an auto-fit grid. */}
          <RadioCardGroup value={runtime} onValueChange={setRuntime} name="runtime-icons" min="140px">
            <RadioCard value="native" icon={<Glyph d={cpuIcon} />} title="Native" blurb="Gateway loop" />
            <RadioCard value="acp" icon={<Glyph d={botIcon} />} title="ACP" blurb="CLI agent" />
            <RadioCard value="managed" icon={<Glyph d={cpuIcon} />} title="Managed" blurb="Disabled" disabled />
          </RadioCardGroup>
          {/* Actions are independent controls inside the card border. */}
          <RadioCardGroup value={runtime} onValueChange={setRuntime} name="runtime-actions">
            <RadioCard value="native" title="Native model" blurb="Gateway loop"
              action={<Button size="sm" variant="ghost" onClick={() => setPreview("Native includes the gateway loop.")}>What's included →</Button>} />
            <RadioCard value="acp" title="Coding agent" blurb="CLI agent"
              action={<Button size="sm" variant="ghost" onClick={() => setPreview("Coding agent includes CLI integration.")}>What's included →</Button>} />
          </RadioCardGroup>
          <p role="status" style={{ margin: 0, fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>{preview}</p>
        </div>
      );
    }
    return <Demo />;
  },
};
