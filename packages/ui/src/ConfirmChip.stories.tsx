import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties, ReactNode } from "react";
import { useRef, useState } from "react";
import { ConfirmChip, ConfirmChipRejected } from "./ai";
import { Button } from "./primitives";
import { DARK, LIGHT } from "./themes/base";

const meta: Meta = { title: "Components/AI/ConfirmChip" };
export default meta;
type Story = StoryObj;

// A realistic host surface: the chip sits under proposed content, so frame it in a
// bounded column like a chat panel would.
function Frame({ children }: { children: ReactNode }) {
  return <div style={{ maxWidth: 520, display: "flex", flexDirection: "column", gap: "var(--pl-space-3)" }}>{children}</div>;
}

// A tiny "last action" readout so the interactive stories show what the chip called.
function useOutcome() {
  const [outcome, setOutcome] = useState<string>("—");
  const note = (
    <p style={{ margin: 0, fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
      Last action: <strong style={{ color: "var(--pl-color-fg)" }}>{outcome}</strong>
    </p>
  );
  return { outcome, setOutcome, note };
}

// ── Default ──────────────────────────────────────────────────────────────────
export const Default: Story = {
  render: () => {
    function Demo() {
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey="p1"
            title="Send to chat:"
            onConfirm={(always) => setOutcome(`confirmed (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome("dismissed")}
          >
            Summarize the Q3 revenue table and post it to #finance.
          </ConfirmChip>
          {note}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── WithTrust ────────────────────────────────────────────────────────────────
export const WithTrust: Story = {
  render: () => {
    function Demo() {
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey="p1"
            title="Send to chat:"
            trustLabel="Always allow from this artifact"
            onConfirm={(always) => setOutcome(`confirmed (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome("dismissed")}
          >
            Open the deployment runbook for the staging cluster.
          </ConfirmChip>
          {note}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── Warning ──────────────────────────────────────────────────────────────────
export const Warning: Story = {
  render: () => {
    function Demo() {
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey="p1"
            tone="warning"
            title="Run this command?"
            confirmLabel="Run"
            trustLabel="Always allow from this artifact"
            onConfirm={(always) => setOutcome(`confirmed (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome("dismissed")}
          >
            rm -rf ./build && pnpm --filter @protolabsai/payload deploy --prod
          </ConfirmChip>
          {note}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── LongProposal (scrolls, never clips) ────────────────────────────────────────
const LONG_PROPOSAL = [
  "Post the following release note to the #launch channel:",
  "",
  "We're shipping ConfirmChip — an inline, non-modal confirm that attaches to proposed content. The frame proposes; the operator decides in place, and the component owns the security invariants so no consumer can get them wrong.",
  "",
  "Trust is scoped to a single proposal and resets whenever the proposal changes. Activation is latched one-shot so a double click, a stray Enter, or an Escape can never send twice.",
  "",
  "The proposal itself is always fully readable: the content region scrolls past this height rather than clipping or ellipsising, and long unbroken tokens like https://example.com/a/very/long/path/that/would/otherwise/overflow wrap instead of forcing a sideways scrollbar.",
].join("\n");

export const LongProposal: Story = {
  render: () => {
    function Demo() {
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey="p1"
            title="Send to chat:"
            trustLabel="Always allow from this artifact"
            onConfirm={(always) => setOutcome(`confirmed (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome("dismissed")}
          >
            {LONG_PROPOSAL}
          </ConfirmChip>
          {note}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── Rejected ──────────────────────────────────────────────────────────────────
export const Rejected: Story = {
  render: () => {
    function Demo() {
      const [dismissed, setDismissed] = useState(false);
      return (
        <Frame>
          {dismissed ? (
            <p style={{ margin: 0, fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>
              Notice dismissed.
            </p>
          ) : (
            <ConfirmChipRejected onDismiss={() => setDismissed(true)}>
              This frame can't send to chat while the agent is busy.
            </ConfirmChipRejected>
          )}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── NewProposalResetsTrust ─────────────────────────────────────────────────────
/** Interactive proof of the trust-reset + latch invariants: tick "Always allow",
 *  then swap the proposal. The checkbox comes back UNCHECKED and the latch re-arms,
 *  because the component keys its body on `proposalKey` — the consumer never passes
 *  a React `key`. */
export const NewProposalResetsTrust: Story = {
  render: () => {
    function Demo() {
      const proposals = [
        "Summarize the Q3 revenue table and post it to #finance.",
        "Draft a reply to the vendor and send it to #ops.",
        "Create a calendar hold for the launch retro.",
      ];
      const [i, setI] = useState(0);
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey={i}
            title="Send to chat:"
            trustLabel="Always allow from this artifact"
            onConfirm={(always) => setOutcome(`confirmed proposal #${i} (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome(`dismissed proposal #${i}`)}
          >
            {proposals[i % proposals.length]}
          </ConfirmChip>
          <div style={{ display: "flex", gap: "var(--pl-space-2)", alignItems: "center" }}>
            <Button size="sm" onClick={() => setI((n) => n + 1)}>
              Propose next (new proposalKey)
            </Button>
            {note}
          </div>
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── InComposerContext (focus never leaves the composer) ────────────────────────
/** The chip renders ABOVE a focused textarea. Because it never autoFocuses, never
 *  portals, and never calls `.focus()`, the caret stays in the composer while the
 *  chip waits — type after the story loads and you keep typing uninterrupted. */
export const InComposerContext: Story = {
  render: () => {
    function Demo() {
      const ref = useRef<HTMLTextAreaElement>(null);
      const { setOutcome, note } = useOutcome();
      return (
        <Frame>
          <ConfirmChip
            proposalKey="p1"
            title="Send to chat:"
            trustLabel="Always allow from this artifact"
            onConfirm={(always) => setOutcome(`confirmed (alwaysAllow=${always})`)}
            onDismiss={() => setOutcome("dismissed")}
          >
            Insert the generated SQL into the current message.
          </ConfirmChip>
          <textarea
            ref={ref}
            autoFocus
            className="pl-input"
            rows={3}
            defaultValue="Keep typing here — focus stays in this composer even while the chip is open."
            aria-label="Message composer"
            style={{ width: "100%", boxSizing: "border-box" }}
          />
          {note}
        </Frame>
      );
    }
    return <Demo />;
  },
};

// ── DarkAndLight (both themes side by side) ─────────────────────────────────────
/** Each column re-scopes the design tokens onto its own subtree (and carries the
 *  matching `data-theme`), so the chip is shown in BOTH themes at once regardless of
 *  the toolbar. */
function ThemeColumn({ mode }: { mode: "light" | "dark" }) {
  const vars = (mode === "light" ? LIGHT : DARK) as unknown as CSSProperties;
  return (
    <div
      data-theme={mode}
      style={{
        ...vars,
        flex: 1,
        minWidth: 260,
        padding: "var(--pl-space-4)",
        background: "var(--pl-color-bg)",
        border: "var(--pl-border-width) solid var(--pl-color-border)",
        borderRadius: "var(--pl-radius-lg)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--pl-space-2)",
      }}
    >
      <span style={{ fontSize: "var(--pl-font-size-sm)", color: "var(--pl-color-fg-muted)" }}>{mode}</span>
      <ConfirmChip
        proposalKey="p1"
        title="Send to chat:"
        trustLabel="Always allow from this artifact"
        onConfirm={() => {}}
        onDismiss={() => {}}
      >
        Summarize the Q3 revenue table and post it to #finance.
      </ConfirmChip>
      <ConfirmChip proposalKey="p2" tone="warning" title="Run this command?" confirmLabel="Run" onConfirm={() => {}} onDismiss={() => {}}>
        rm -rf ./build
      </ConfirmChip>
      <ConfirmChipRejected onDismiss={() => {}}>This frame can't send to chat while the agent is busy.</ConfirmChipRejected>
    </div>
  );
}

export const DarkAndLight: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--pl-space-3)" }}>
      <ThemeColumn mode="light" />
      <ThemeColumn mode="dark" />
    </div>
  ),
};
