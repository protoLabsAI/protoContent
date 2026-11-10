import type { Meta, StoryObj } from "@storybook/react";
import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { CommandPalette, createPaletteRegistry, pluginView } from "./command-palette";
import { Button } from "./primitives";
import { Field } from "./forms";
import { ConfirmDialog, Dialog, Drawer, Lightbox, Popover, PopoverClose, Tooltip, ToastProvider, useToast } from "./overlays";

const meta: Meta = { title: "Components/Overlays" };
export default meta;
type Story = StoryObj;

export const PopoverStory: Story = {
  name: "Popover",
  render: () => (
    <div style={{ display: "flex", gap: 40, padding: 40, justifyContent: "center" }}>
      <Popover trigger={<Button>Filter ▾</Button>}>
        <div style={{ display: "grid", gap: 10 }}>
          <Field label="Search" value="" placeholder="agent name…" />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <PopoverClose>
              <Button size="sm" variant="ghost">
                Cancel
              </Button>
            </PopoverClose>
            <PopoverClose>
              <Button size="sm" variant="primary">
                Apply
              </Button>
            </PopoverClose>
          </div>
        </div>
      </Popover>
      <Popover side="right" align="start" trigger={<Button variant="ghost">Details →</Button>}>
        Anchored floating content — collision-aware, dismiss on outside-click or Esc. The generic
        primitive under filters, pickers, and comboboxes.
      </Popover>
    </div>
  ),
};

export const Modal: Story = {
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button variant="primary" onClick={() => setOpen(true)}>
            Open dialog
          </Button>
          <Dialog
            open={open}
            onClose={() => setOpen(false)}
            title="Rename workflow"
            footer={
              <>
                <Button onClick={() => setOpen(false)}>Cancel</Button>
                <Button variant="primary" onClick={() => setOpen(false)}>
                  Save
                </Button>
              </>
            }
          >
            <Field label="Name" value="streaming-router" />
            <p style={{ marginTop: 12 }}>Esc, the × button, or a backdrop click all close it. Focus is trapped inside.</p>
          </Dialog>
        </>
      );
    }
    return <Demo />;
  },
};

export const DialogPadding: Story = {
  name: "Dialog padding",
  render: () => {
    function Demo() {
      const [padding, setPadding] = useState<"default" | "roomy" | "none" | null>(null);
      return (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["default", "roomy", "none"] as const).map((p) => (
            <Button key={p} onClick={() => setPadding(p)}>
              Open {p}
            </Button>
          ))}
          <Dialog
            open={padding != null}
            onClose={() => setPadding(null)}
            title={`padding="${padding ?? "default"}"`}
            padding={padding ?? "default"}
          >
            <p style={{ margin: 0 }}>
              The body padding is the opt-in <code>padding</code> prop: <code>default</code> keeps the DS
              default (16px), <code>roomy</code> gives content dialogs 24px, and <code>none</code> flushes
              it to 0 for edge-to-edge bodies.
            </p>
          </Dialog>
        </div>
      );
    }
    return <Demo />;
  },
};

// One focused Dialog padding demo — opens on the real component so the body spacing
// is directly visible. Open by default (the whole point is to SHOW the padding);
// closing it leaves the button to reopen.
function DialogPaddingDemo({ padding }: { padding: "default" | "roomy" | "none" }) {
  const [open, setOpen] = useState(true);
  const copy = {
    default: "the DS default — 16px (--pl-space-4).",
    roomy: "airier content dialogs — 24px (--pl-space-6).",
    none: "flush to 0 for edge-to-edge bodies.",
  }[padding];
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open padding=&quot;{padding}&quot;
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`padding="${padding}"`} padding={padding}>
        <p style={{ margin: 0 }}>
          This body uses <code>padding=&quot;{padding}&quot;</code>: {copy}
        </p>
      </Dialog>
    </>
  );
}

/** Dialog padding — `default`: the DS default body padding (16px / `--pl-space-4`). */
export const DialogPaddingDefault: Story = {
  name: "Dialog padding — default",
  render: () => <DialogPaddingDemo padding="default" />,
};

/** Dialog padding — `roomy`: airier content dialogs (24px / `--pl-space-6`). */
export const DialogPaddingRoomy: Story = {
  name: "Dialog padding — roomy",
  render: () => <DialogPaddingDemo padding="roomy" />,
};

/** Dialog padding — `none`: flushes the body to 0 for edge-to-edge content. */
export const DialogPaddingNone: Story = {
  name: "Dialog padding — none",
  render: () => <DialogPaddingDemo padding="none" />,
};

// One focused Dialog height demo — opens on the real component so the fixed height and
// the flex-filling, internally-scrolling body are directly visible. A tall stack of
// paragraphs overflows the body so the scroll is obvious; the footer stays pinned.
function DialogHeightDemo({ height }: { height: "content" | "tall" | "fill" }) {
  const [open, setOpen] = useState(true);
  const copy = {
    content: "sized to its content — today's default, capped by the shared max-height.",
    tall: "a fixed tall height (min(90dvh, 1000px)); the body flex-fills and scrolls.",
    fill: "grown to the viewport cap; the body flex-fills and scrolls.",
  }[height];
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open height=&quot;{height}&quot;
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`height="${height}"`}
        height={height}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <p style={{ marginTop: 0 }}>
          This dialog uses <code>height=&quot;{height}&quot;</code>: {copy}
        </p>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i}>
            Row {i + 1} — the head and footer stay pinned while this body scrolls independently.
          </p>
        ))}
      </Dialog>
    </>
  );
}

/** Dialog height — `tall`: a fixed tall dialog (`min(90dvh, 1000px)`) whose body flex-fills and scrolls. */
export const DialogHeightTall: Story = {
  name: "Dialog height — tall",
  render: () => <DialogHeightDemo height="tall" />,
};

/** Dialog height — `fill`: the dialog grows to the viewport cap; its body flex-fills and scrolls. */
export const DialogHeightFill: Story = {
  name: "Dialog height — fill",
  render: () => <DialogHeightDemo height="fill" />,
};

/** Dialog height — `content` (default): sized to its content, capped by the shared max-height. */
export const DialogHeightContent: Story = {
  name: "Dialog height — content",
  render: () => <DialogHeightDemo height="content" />,
};

// A focused Dialog `size="wide"` + `height="fill"` demo — opens on the real component so the
// pairing is directly visible: `wide` widens it to 100dvw less a --pl-space-4 gutter each side,
// `fill` grows it to the viewport cap, and together they leave an even --pl-space-4 margin on all
// four sides — a full-bleed app view (e.g. an editor). Reuses the DialogHeightDemo shape: a tall
// paragraph stack overflows the body so the internal scroll is obvious while head/footer stay pinned.
function DialogWideFillDemo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open size=&quot;wide&quot; height=&quot;fill&quot;
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={'size="wide" height="fill"'}
        size="wide"
        height="fill"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <p style={{ marginTop: 0 }}>
          This dialog pairs <code>size=&quot;wide&quot;</code> (near-full-screen width —{" "}
          <code>100dvw</code> less a <code>--pl-space-4</code> gutter each side) with{" "}
          <code>height=&quot;fill&quot;</code> (grown to the viewport cap), leaving an even{" "}
          <code>--pl-space-4</code> margin on all four sides. The head and footer stay pinned
          while this body flex-fills and scrolls independently.
        </p>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i}>
            Row {i + 1} — the head and footer stay pinned while this body scrolls independently.
          </p>
        ))}
      </Dialog>
    </>
  );
}

/** Dialog `size="wide"` + `height="fill"` — a near-full-screen app view (width is `100dvw` less a
 *  `--pl-space-4` gutter each side, height grown to the viewport cap) with an even `--pl-space-4`
 *  margin on all four sides; the body flex-fills and scrolls while the head/footer stay pinned. */
export const DialogWideFill: Story = {
  name: "Dialog size — wide + fill",
  render: () => <DialogWideFillDemo />,
};

export const Confirm: Story = {
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(false);
      const [deleted, setDeleted] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Delete agent…</Button>
          {deleted && <span style={{ marginLeft: 12, fontFamily: "var(--pl-font-mono)", fontSize: 12 }}>deleted.</span>}
          <ConfirmDialog
            open={open}
            title="Delete this agent?"
            destructive
            confirmLabel="Delete"
            onConfirm={() => {
              setDeleted(true);
              setOpen(false);
            }}
            onClose={() => setOpen(false)}
          >
            This removes the agent and its run history. This cannot be undone.
          </ConfirmDialog>
        </>
      );
    }
    return <Demo />;
  },
};

export const SidePanel: Story = {
  render: () => {
    function Demo() {
      const [side, setSide] = useState<"left" | "right" | "top" | "bottom" | null>(null);
      return (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["left", "right", "top", "bottom"] as const).map((s) => (
            <Button key={s} onClick={() => setSide(s)}>
              Open {s}
            </Button>
          ))}
          <Drawer open={side != null} side={side ?? "right"} title="Event detail" onClose={() => setSide(null)}>
            <p>
              Slides in from the {side}. Left/right are full-height columns; top/bottom are full-width
              sheets (mobile bottom-sheet). Same dismiss + focus-trap behavior as Dialog.
            </p>
          </Drawer>
        </div>
      );
    }
    return <Demo />;
  },
};

// A focused Drawer `side="bottom"` + `fullScreen` demo — opens the real bottom sheet at full screen
// (100dvh, edge-to-edge, with safe-area insets) so the contract is directly visible: a full-screen
// sheet fills the viewport and leaves no backdrop to tap, so the `title` supplies the close (×) button
// — the only way out besides Esc. A tall paragraph stack overflows the body so it scrolls while the
// head/footer stay pinned. The trailing muted note calls out the viewport-fit=cover requirement.
function DrawerFullScreenSheetDemo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open full-screen sheet
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        side="bottom"
        fullScreen
        title="Full-screen sheet"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <p style={{ marginTop: 0 }}>
          A <code>side=&quot;bottom&quot;</code> sheet with <code>fullScreen</code> covers the whole
          viewport (100dvh, edge-to-edge) with safe-area insets — for an app view that needs the full
          screen. It leaves no backdrop to tap, so the <code>title</code> supplies the close (×) button:
          the only way out besides Esc. The head and footer stay pinned while this body scrolls.
        </p>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i}>
            Row {i + 1} — the head and footer stay pinned while this body scrolls independently.
          </p>
        ))}
        <p style={{ marginTop: "var(--pl-space-4)", color: "var(--pl-color-fg-muted)", fontSize: "var(--pl-font-size-sm)" }}>
          The safe-area insets only take effect when the consumer opts its viewport into the display
          cutout — set <code>viewport-fit=cover</code> on the page&apos;s viewport meta tag.
        </p>
      </Drawer>
    </>
  );
}

/** Drawer `side="bottom"` + `fullScreen` — a full-screen bottom sheet (100dvh, edge-to-edge, with
 *  safe-area insets). The safe-area insets need `viewport-fit=cover` on the consumer's viewport meta
 *  tag; because a full-screen sheet has no backdrop to tap, the `title` supplies the close (×) button
 *  (the only way out besides Esc). */
export const DrawerFullScreenSheet: Story = {
  name: "Drawer — full-screen sheet",
  render: () => <DrawerFullScreenSheetDemo />,
};

export const LightboxStory: Story = {
  name: "Lightbox",
  render: () => {
    function Demo() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>View image fullscreen</Button>
          <Lightbox
            open={open}
            onClose={() => setOpen(false)}
            src="https://placehold.co/1600x900/1a1a1f/9b87f2?text=protoLabs.studio"
            alt="protoLabs placeholder"
          />
          <p style={{ marginTop: 12, fontSize: 13, color: "var(--pl-color-fg-muted)" }}>
            Body-portaled fullscreen image overlay — up to 96vw × 96vh on the scrim. Esc, backdrop, or ×
            closes. The markdown kit&apos;s image fullscreen control opens this.
          </p>
        </>
      );
    }
    return <Demo />;
  },
};

export const Toasts: Story = {
  render: () => {
    function Trigger() {
      const toast = useToast();
      return (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button onClick={() => toast({ message: "Saved." })}>neutral</Button>
          <Button onClick={() => toast({ tone: "success", title: "deployed", message: "Image is live on the studio stack." })}>
            success
          </Button>
          <Button onClick={() => toast({ tone: "warning", title: "heads up", message: "main is protected — open a PR." })}>
            warning
          </Button>
          <Button onClick={() => toast({ tone: "error", title: "failed", message: "Build red on the sixth attempt.", duration: 8000 })}>
            error
          </Button>
        </div>
      );
    }
    return (
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    );
  },
};

// The `--pl-toast-offset-top` hook. A host with a fixed header sets the variable (here on the
// wrapper the stack inherits from) and the top-anchored stack drops below the header — no
// `.pl-toast-stack` restyle. It's added to the DS top inset and the safe-area inset, so unset
// (default 0) rendering is unchanged. Simulated here with a 52px faux app bar (protoAgent's
// mobile shell height); the fixed toolbar sits atop it and toasts clear both.
export const ToastTopOffset: Story = {
  name: "Toasts — top offset (fixed-header hook)",
  render: () => {
    function Trigger() {
      const toast = useToast();
      return (
        <Button variant="primary" onClick={() => toast({ tone: "success", title: "clears the header", message: "Pushed 52px down by --pl-toast-offset-top." })}>
          Push a top toast
        </Button>
      );
    }
    return (
      // The variable inherits down to the ToastProvider's `.pl-toast-stack`, offsetting the
      // top-anchored stacks by 52px so they clear the faux header above.
      <div style={{ position: "relative", minHeight: 220, "--pl-toast-offset-top": "52px" } as CSSProperties}>
        <div
          style={{
            position: "sticky",
            top: 0,
            height: 52,
            display: "flex",
            alignItems: "center",
            padding: "0 var(--pl-space-4)",
            background: "var(--pl-color-bg-raised)",
            borderBottom: "var(--pl-border-width) solid var(--pl-color-border)",
            color: "var(--pl-color-fg)",
            fontFamily: "var(--pl-font-mono)",
            fontSize: 12,
          }}
        >
          fixed 52px header — toasts clear it
        </div>
        <ToastProvider position="top-right">
          <div style={{ padding: "var(--pl-space-4)" }}>
            <Trigger />
            <p style={{ marginTop: 12, fontSize: 13, color: "var(--pl-color-fg-muted)" }}>
              Set <code>--pl-toast-offset-top</code> on any ancestor of the stack (e.g. <code>:root</code>) to move
              top-positioned toasts down below a fixed header. Unset, it defaults to 0 and rendering is unchanged.
            </p>
          </div>
        </ToastProvider>
      </div>
    );
  },
};

export const Tooltips: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 40, padding: 60, justifyContent: "center" }}>
      <Tooltip label="on top">
        <Button>top</Button>
      </Tooltip>
      <Tooltip label="on the bottom" side="bottom">
        <Button>bottom</Button>
      </Tooltip>
      <Tooltip label="to the left" side="left">
        <Button>left</Button>
      </Tooltip>
      <Tooltip label="to the right" side="right">
        <Button>right</Button>
      </Tooltip>
    </div>
  ),
};

/** Escape peels off the popover, then the nested dialog, then the parent. */
export const StackedEscape: Story = {
  render: () => {
    function Demo() {
      const [outer, setOuter] = useState(false);
      const [inner, setInner] = useState(false);
      return (
        <>
          <Button onClick={() => setOuter(true)}>Open parent dialog</Button>
          <Dialog open={outer} onClose={() => setOuter(false)} title="Parent dialog">
            <Button onClick={() => setInner(true)}>Open nested dialog</Button>
            <Dialog open={inner} onClose={() => setInner(false)} title="Nested dialog">
              <Popover trigger={<Button>Open popover</Button>}>
                <Button>Popover action</Button>
              </Popover>
            </Dialog>
          </Dialog>
        </>
      );
    }
    return <Demo />;
  },
};


/** Modal palette Escape participates in the same layer stack as its parent. */
export const PaletteInDialog: Story = {
  render: () => {
    function Demo() {
      const [dialog, setDialog] = useState(false);
      const [palette, setPalette] = useState(false);
      const registry = useMemo(() => createPaletteRegistry({
        commands: [
          { id: "detail", label: "Open detail", run: ctx => ctx.enter("detail") },
          { id: "frame", label: "Open iframe", run: ctx => ctx.enter("frame") },
        ],
        views: [
          { id: "detail", title: "Detail", render: () => <Button onKeyDown={e => {
            if (e.key === "Escape") e.preventDefault();
          }}>Child claims Escape</Button> },
          pluginView({ id: "frame", title: "Frame", srcDoc: "<button>Frame action</button>" }),
        ],
      }), []);
      return <>
        <Button onClick={() => setDialog(true)}>Open host dialog</Button>
        <output aria-label="Layer state">{JSON.stringify({ dialog, palette })}</output>
        <Dialog open={dialog} onClose={() => setDialog(false)} title="Palette host">
          <Button onClick={() => setPalette(true)}>Open nested palette</Button>
          <CommandPalette open={palette} onOpenChange={setPalette} registry={registry} />
        </Dialog>
      </>;
    }
    return <Demo />;
  },
};
