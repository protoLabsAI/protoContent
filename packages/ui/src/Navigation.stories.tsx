import type { Meta, StoryObj } from "@storybook/react";
import { Accordion, AccordionItem } from "./navigation";

const meta: Meta = { title: "Components/Navigation/Accordion" };
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <Accordion>
        <AccordionItem title="What ships in the open core?" defaultOpen>
          The substrate — schemas, specs, the content pipeline. MIT, free to fork.
        </AccordionItem>
        <AccordionItem title="How does voice context load?">
          Per surface, via the MCP server — composed into the system prompt of any drafting call.
        </AccordionItem>
        <AccordionItem title="Where do the paid edges sit?">
          Hosted version, premium features, guided courses — riding on top. The core is never paywalled.
        </AccordionItem>
        <AccordionItem title="Locked section (disabled)" disabled>
          Not available.
        </AccordionItem>
      </Accordion>
    </div>
  ),
};
