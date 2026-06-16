import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Checkbox, Combobox, Field, Input, Radio, RadioGroup, Select, Switch, Textarea } from "./forms";

const meta: Meta = { title: "Components/Forms" };
export default meta;
type Story = StoryObj;

export const Inputs: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 360 }}>
      <Field label="Inline field (label + input)" value="streaming-router" />
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--pl-color-fg-muted)" }}>
          Standalone Input
        </span>
        <Input placeholder="e.g. claude-opus-4-8" />
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--pl-color-fg-muted)" }}>
          Select
        </span>
        <Select defaultValue="a2a">
          <option value="in-process">in-process</option>
          <option value="a2a">remote A2A</option>
          <option value="fn">function handler</option>
        </Select>
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--pl-color-fg-muted)" }}>
          Textarea
        </span>
        <Textarea placeholder="System prompt…" />
      </label>
      <Input placeholder="disabled" disabled />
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
