// Focus restoration for PromptInput's attachment row (WCAG 2.4.3).
//
// Kept out of ai.tsx on purpose: ai.tsx holds the invariant that its passive AI
// surfaces (ConfirmChip etc.) never move focus — confirm-chip.test.mjs scans that
// file for `.focus(`. This helper only runs in direct response to the user removing
// a chip they were operating, so focus has to land somewhere deliberate instead of
// falling to <body> when the removed control leaves the DOM.

/** Focus the first candidate that is connected and actually takes focus; when none
 *  does, fall back to the first enabled button inside `root`. */
export function restoreFocus(candidates: Array<HTMLElement | null | undefined>, root: HTMLElement | null): void {
  for (const el of candidates) {
    if (!el || !el.isConnected || (el as HTMLButtonElement | HTMLTextAreaElement).disabled) continue;
    el.focus();
    if (el.ownerDocument.activeElement === el) return;
  }
  root?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
}
