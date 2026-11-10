---
"@protolabsai/ui": minor
"@protolabsai/ui-css": minor
---

SideNav: add an additive `collapsed` prop that forces the compact ghost-trigger picker (radio DS `Menu`) at ANY container width, with no section rail. Previously the ghost trigger + radio Menu only appeared with `responsive` set AND the container under ~15rem; `collapsed` renders only that collapsed branch (plus the `header`) regardless of width, for layouts with no room for a rail (e.g. a wide modal header). The wrap gains `pl-sidenav-wrap--collapsed` (CSS: `.pl-sidenav-wrap--collapsed > .pl-sidenav__collapsed { display: flex }`), and `collapsed` wins over `responsive` when both are set. The whole preserved menu contract is reused verbatim — `aria-labelledby` trigger name (visible label + hidden context, WCAG 2.5.3/4.1.2), Radix roving focus / typeahead / Enter-Space-Escape-Home-End, focus return to the trigger on close, disabled/locked rows unselectable, group labels as `MenuLabel` headings. Non-breaking: omitting `collapsed` leaves both responsive and non-responsive output byte-identical.
