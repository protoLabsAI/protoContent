import type { Meta, StoryObj } from "@storybook/react";
import { Changelog, ChangelogChange, ChangelogEntry, Heading, Lead } from "./marketing";
import { TextLink } from "./primitives";

const meta: Meta = { title: "Components/Marketing/Changelog", parameters: { layout: "fullscreen" } };
export default meta;
type Story = StoryObj;

const Page = ({ children }: { children: React.ReactNode }) => (
  <div style={{ maxWidth: 680, margin: "0 auto", padding: "64px 24px" }}>
    <Heading style={{ fontSize: "2rem" }}>Changelog</Heading>
    <Lead>Every release, newest first.</Lead>
    {children}
    <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid var(--pl-color-border)" }}>
      <p style={{ fontSize: 13, color: "var(--pl-color-fg-subtle)" }}>
        Full release notes and source on <TextLink href="#" external>GitHub Releases</TextLink>.
      </p>
    </div>
  </div>
);

/** User-facing — flat bullets, LLM-summarized voice. The marketing-site layout. */
export const UserFacing: Story = {
  render: () => (
    <Page>
      <Changelog>
        <ChangelogEntry version="@protolabsai/ui@0.11.0" date="Jun 9, 2026" latest href="#">
          <ChangelogChange>Avatars and removable tags for identity and filters</ChangelogChange>
          <ChangelogChange>A bottom utility bar in the app shell for global status and actions</ChangelogChange>
          <ChangelogChange>Form toggles now associate with external labels</ChangelogChange>
        </ChangelogEntry>
        <ChangelogEntry version="@protolabsai/ui@0.10.0" date="Jun 9, 2026" href="#">
          <ChangelogChange>Popover — anchored floating content for filters and pickers</ChangelogChange>
        </ChangelogEntry>
        <ChangelogEntry version="@protolabsai/ui@0.9.0" date="Jun 9, 2026" href="#">
          <ChangelogChange>Drag a rail icon to reorder, or across to the other rail</ChangelogChange>
        </ChangelogEntry>
        <ChangelogEntry version="@protolabsai/design@0.5.0" date="Jun 9, 2026" href="#">
          <ChangelogChange>Light mode, OS-driven, with a white-label token set</ChangelogChange>
        </ChangelogEntry>
      </Changelog>
    </Page>
  ),
};

/** Technical — typed entries (Keep-a-Changelog style) off the same layout. */
export const Technical: Story = {
  render: () => (
    <Page>
      <Changelog>
        <ChangelogEntry version="ui@0.11.0" date="2026-06-09" latest href="#">
          <ChangelogChange tag="added">Avatar, AvatarGroup, Tag (removable chip)</ChangelogChange>
          <ChangelogChange tag="added">AppShell utilityBar slot + UtilityBar container</ChangelogChange>
          <ChangelogChange tag="fixed">Checkbox/Switch spread ...rest for external-label association (#155)</ChangelogChange>
        </ChangelogEntry>
        <ChangelogEntry version="ui@0.10.0" date="2026-06-09" href="#">
          <ChangelogChange tag="added">Popover + PopoverClose (Radix)</ChangelogChange>
        </ChangelogEntry>
        <ChangelogEntry version="ui@0.9.0" date="2026-06-09" href="#">
          <ChangelogChange tag="added">AppShell rail drag-and-drop + cross-rail (dnd-kit)</ChangelogChange>
          <ChangelogChange tag="changed">Drag overlay reuses the rail-item renderer (keeps badge/dot)</ChangelogChange>
        </ChangelogEntry>
      </Changelog>
    </Page>
  ),
};
