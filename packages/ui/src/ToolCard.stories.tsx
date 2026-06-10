import type { Meta, StoryObj } from "@storybook/react";
import { ToolCard, ToolCardList, ToolSection } from "./tool-card";

const meta: Meta = { title: "Components/ToolCard" };
export default meta;
type Story = StoryObj;

const Mono = ({ children }: { children: string }) => (
  <pre style={{ margin: 0, fontFamily: "var(--pl-font-mono)", fontSize: 12, color: "var(--pl-color-fg-muted)", whiteSpace: "pre-wrap" }}>{children}</pre>
);

const Globe = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);

/** The three states + a collapsed (no-detail) running call. Body is a host slot —
 *  here filled with `ToolSection`s; in protoAgent it's the per-tool value renderer. */
export const States: Story = {
  render: () => (
    <div style={{ maxWidth: 460 }}>
      <ToolCardList>
        <ToolCard
          name="web_fetch"
          status="done"
          icon={<Globe />}
          duration={1240}
          defaultOpen
          actions={
            <button
              type="button"
              className="pl-btn pl-btn--ghost pl-btn--icon pl-btn--sm"
              title="Re-run"
              onClick={(e) => e.stopPropagation()}
            >
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15" />
              </svg>
            </button>
          }
        >
          <ToolSection label="input" copyText='{"url":"https://protolabs.studio"}'>
            <Mono>{`{ "url": "https://protolabs.studio" }`}</Mono>
          </ToolSection>
          <ToolSection label="result" copyText="200 OK · 18kb">
            <Mono>200 OK · 18kb · text/html</Mono>
          </ToolSection>
        </ToolCard>
        <ToolCard name="web_search" status="running" duration={820}>
          <ToolSection label="input">
            <Mono>protoLabs design system</Mono>
          </ToolSection>
        </ToolCard>
        <ToolCard name="calculator" status="error">
          <ToolSection label="result">
            <Mono>SyntaxError: unexpected token</Mono>
          </ToolSection>
        </ToolCard>
        <ToolCard name="current_time" status="done" duration={12} />
      </ToolCardList>
    </div>
  ),
};

/** Subagent `task` with nested child tool calls (the `parentId` grouping). */
export const Nested: Story = {
  render: () => (
    <div style={{ maxWidth: 460 }}>
      <ToolCard
        name="task"
        status="done"
        duration={4300}
        nested={
          <>
            <ToolCard name="web_search" status="done" duration={910}>
              <ToolSection label="result"><Mono>7 results</Mono></ToolSection>
            </ToolCard>
            <ToolCard name="web_fetch" status="done" duration={1320}>
              <ToolSection label="result"><Mono>200 OK</Mono></ToolSection>
            </ToolCard>
          </>
        }
      >
        <ToolSection label="input"><Mono>research the brand voice</Mono></ToolSection>
      </ToolCard>
    </div>
  ),
};
