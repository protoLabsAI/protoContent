import type { Meta, StoryObj } from "@storybook/react";
import { Button, Container, Eyebrow, GradientText, Hero, HeroActions, Heading, Lead, Section, SectionIntro } from "./index";

const meta: Meta = { title: "Components/Content" };
export default meta;
type Story = StoryObj;

export const HeroBlock: Story = {
  render: () => (
    <Container>
      <Hero>
        <Eyebrow>protoLabs.studio</Eyebrow>
        <h1>
          We build systems that <GradientText>build themselves</GradientText>.
        </h1>
        <Lead>
          One operator, a fleet of agents. The patterns that ship our work are open to study and steal —
          no roadmaps, no hand-holding.
        </Lead>
        <HeroActions>
          <Button variant="primary">Read the patterns</Button>
          <Button>See the stack</Button>
        </HeroActions>
      </Hero>
    </Container>
  ),
};

export const SectionHeader: Story = {
  render: () => (
    <Container>
      <Section>
        <Eyebrow>How it works</Eyebrow>
        <Heading>Voice as code</Heading>
        <SectionIntro>
          The brand voice lives in JSON Schema, composes into a system prompt, and every agent reads it
          before drafting. Change the spec, the whole surface restyles.
        </SectionIntro>
      </Section>
    </Container>
  ),
};
