import type { RefObject } from "react";
import { useEffect, useRef } from "react";

type OverlayEntry = {
  token: symbol;
  node: RefObject<HTMLElement | null>;
  close: () => void;
};
const overlayStack: OverlayEntry[] = [];
let bodyOverflow = "";
const escapeSamples = new WeakMap<KeyboardEvent, { top: OverlayEntry; interactiveAbove: boolean }>();

function sampleOverlayEscape(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  // Sample once, before Radix or an onClose can synchronously unmount a layer.
  const top = overlayStack[overlayStack.length - 1];
  if (!top) return;
  const poppers = document.querySelectorAll<HTMLElement>(
    '[data-radix-popper-content-wrapper] > [data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]',
  );
  const interactiveAbove = Array.from(poppers).some((popper) => {
    // Tooltip dismissal is respected through defaultPrevented, not this DOM backstop.
    if (popper.matches('[role="tooltip"]') || popper.querySelector('[role="tooltip"]')) return false;
    // Portals later in body are above this overlay; an older popper underneath a
    // newly opened dialog must not prevent that dialog from closing.
    const node = top.node.current;
    return !node || !!(node.compareDocumentPosition(popper) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  escapeSamples.set(event, { top, interactiveAbove });
}

function onOverlayEscape(event: KeyboardEvent) {
  const sample = escapeSamples.get(event);
  escapeSamples.delete(event);
  // React children and Radix get first refusal. A stopped event never reaches
  // this window bubble listener; a prevented event must not dismiss an overlay.
  if (!sample || event.defaultPrevented || sample.interactiveAbove) return;
  // Never fall through to another layer if the sampled one already unmounted.
  if (!overlayStack.includes(sample.top)) return;
  event.preventDefault();
  sample.top.close();
}

/** Internal Escape owner and shared scroll lock for modal overlays and palettes. */
export function useOverlayLayer(open: boolean, onClose: (() => void) | undefined, node: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const entry: OverlayEntry = { token: Symbol("overlay"), node, close: () => closeRef.current?.() };
    if (overlayStack.length === 0) {
      bodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", sampleOverlayEscape, true);
      window.addEventListener("keydown", onOverlayEscape);
    }
    overlayStack.push(entry);
    return () => {
      const index = overlayStack.findIndex((layer) => layer.token === entry.token);
      if (index !== -1) overlayStack.splice(index, 1);
      if (overlayStack.length === 0) {
        window.removeEventListener("keydown", sampleOverlayEscape, true);
        window.removeEventListener("keydown", onOverlayEscape);
        document.body.style.overflow = bodyOverflow;
      }
    };
  }, [open, node]);
}
