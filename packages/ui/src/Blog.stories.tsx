import type { Meta, StoryObj } from "@storybook/react";
import { Empty } from "./primitives";
import { Container } from "./layout";
import { PostItem, PostList, Prose } from "./marketing";

const meta: Meta = { title: "Components/Marketing/Blog" };
export default meta;
type Story = StoryObj;

export const Index: Story = {
  render: () => (
    <Container>
      <PostList>
        <PostItem
          href="#"
          meta="2026-05-29 · engineering"
          title="Six builds to a green Docker image"
          excerpt="The deps stage copied node_modules for the wrong packages. Here's the diagnosis trail and the in-place-install fix."
        />
        <PostItem
          href="#"
          meta="2026-05-20 · decisions"
          title="Why we retired the Python stack"
          excerpt="Consolidating onto Payload + TypeScript. What the migration kept and what it dropped."
        />
        <PostItem
          href="#"
          meta="2026-05-12 · voice"
          title="Pulling the AI voice out of writing"
          excerpt="The tells we ban, the craft we keep, and how the spec enforces both."
        />
      </PostList>
    </Container>
  ),
};

export const EmptyState: Story = {
  render: () => (
    <Container>
      <Empty>No posts yet — the queue is gated on voice landing.</Empty>
    </Container>
  ),
};

export const PostBody: Story = {
  render: () => (
    <Container>
      <Prose>
        <h2>The bet</h2>
        <p>
          We build systems that build themselves. That is not a tagline for a deck — it is the operating
          model. One operator sets direction; a fleet of agents lands the work.
        </p>
        <h3>What ships</h3>
        <ul>
          <li>Patterns, open to study and steal.</li>
          <li>A voice spec that every agent reads before drafting.</li>
          <li>
            A green CI gate — every change lands via <code>PR</code>.
          </li>
        </ul>
        <blockquote>No roadmaps for fork users. No smoothing for newcomers.</blockquote>
        <pre>
          <code>branch → push → PR → CI green → merge → deploy</code>
        </pre>
      </Prose>
    </Container>
  ),
};
