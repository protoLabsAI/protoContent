// Render-time bound for AppShell's right column. The stored width stays verbatim
// (hosts persist it and drag-to-collapse depends on it), so this is computed per render
// and never written back: widening the window restores the saved size.

/** The width the right column is rendered at. The left column keeps `minLeftWidth`, and
 *  the right gets what remains, up to its stored width. There is deliberately no
 *  `minRightWidth` floor: a floor would push the right rail out of the window or take
 *  the left column below its min, and when even that isn't enough the panel narrows
 *  toward 0 but stays mounted, so an embedded view keeps its state. `spanW <= 0` means
 *  not measured yet (SSR, no ResizeObserver, hidden shell): render the stored width. */
export function boundRightWidth(rightWidth: number, spanW: number, minLeftWidth: number): number {
  if (!(spanW > 0)) return rightWidth;
  return Math.min(rightWidth, Math.max(0, spanW - minLeftWidth));
}

/** The px the two columns share: the shell row minus everything else in it (rails, the
 *  divider, reopen strips). Measured rather than hardcoded because which of those render,
 *  and their widths, depend on collapse state and host CSS. */
export function measureColumnSpan(row: HTMLElement): number {
  let span = row.clientWidth;
  for (const child of Array.from(row.children) as HTMLElement[]) {
    if (!child.classList.contains("pl-appshell__col")) span -= child.offsetWidth;
  }
  return Math.max(0, span);
}
