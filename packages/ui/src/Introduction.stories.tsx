import type { Meta, StoryObj } from "@storybook/react";
import { Callout, Divider, Eyebrow } from "./primitives";
import { Container, Row, Section } from "./layout";
import { GradientText, Heading, Hero, Lead, SectionIntro } from "./marketing";

const meta: Meta = {
  title: "Introduction",
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

const code = (text: string) => (
  <pre
    style={{
      background: "var(--pl-color-bg-raised)",
      border: "var(--pl-border-width) solid var(--pl-color-border)",
      borderRadius: "var(--pl-radius)",
      padding: "1rem",
      overflowX: "auto",
      fontFamily: "var(--pl-font-mono)",
      fontSize: 13,
      lineHeight: 1.6,
      color: "var(--pl-color-fg)",
      margin: 0,
    }}
  >
    <code>{text}</code>
  </pre>
);

export const Overview: Story = {
  render: () => (
    <>
      <Hero>
        <Container>
          <Eyebrow>@protolabsai/ui · @protolabsai/design</Eyebrow>
          <h1>
            The protoLabs.studio <GradientText>design system</GradientText>.
          </h1>
          <Lead>
            React primitives built on one token source. Change a token, every component restyles —
            these are the same components that ship the marketing site. Gray and small: content is the
            hero, not the chrome.
          </Lead>
        </Container>
      </Hero>

      <Section>
        <Container>
          <Eyebrow>Install</Eyebrow>
          <SectionIntro>Two packages: the tokens, and the components that read them.</SectionIntro>
          {code(`pnpm add @protolabsai/ui @protolabsai/design

# once, at your app root:
import "@protolabsai/design/css";   // the --pl-* custom properties
import "@protolabsai/ui/styles.css"; // the component styles`)}
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>How it's wired</Eyebrow>
          <SectionIntro>
            One source generates the rest, so nothing drifts. Components are className-only over the
            <code> --pl-* </code> custom properties — no runtime theming layer.
          </SectionIntro>
          <Row
            label="tokens.js"
            desc="The single source. Generates tokens.css (custom properties), tokens.json, and a Tailwind preset."
          />
          <Row
            label="@protolabsai/design"
            desc="Ships the generated tokens + base layer. Sets the dark ground and the type scale."
          />
          <Row
            label="@protolabsai/ui"
            desc="React components over the --pl-* properties. Restyle for free when a token changes."
          />
        </Container>
      </Section>

      <Section>
        <Container>
          <Eyebrow>What's here</Eyebrow>
          <Heading>Components</Heading>
          <SectionIntro style={{ marginBottom: "1.25rem" }}>
            Browse the sidebar. Foundations covers the raw tokens; the rest are the primitives that build
            every page.
          </SectionIntro>
          <Row label="Foundations" desc="Color, type scale, spacing, radius — straight from the tokens." />
          <Row label="Button · Badge" desc="Bordered actions and lowercase status chips." />
          <Row label="Surface" desc="Card, Section, Container, Eyebrow, Stat — the layout shells." />
          <Row label="Row" desc="The label · body · status line that lists tools, repos, patterns." />
          <Row label="Content" desc="Hero, Lead, Heading, SectionIntro, GradientText — page headers." />
          <Row label="Process" desc="Steps, Checks, Deliverables — the consulting-page primitives." />
          <Row label="Blog" desc="PostList, PostItem, Empty, Prose — index and long-form." />
          <Row label="Primitives" desc="Divider, Callout, Kbd, TextLink — technical-content staples." />

          <Divider />

          <Callout tone="info" title="one brand, locked">
            The voice and visual identity are fixed at v4.x. Tokens and components change by generation,
            not by hand — edit the source, not the output.
          </Callout>
        </Container>
      </Section>
    </>
  ),
};
