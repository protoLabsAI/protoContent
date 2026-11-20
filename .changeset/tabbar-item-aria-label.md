---
"@protolabsai/ui": minor
---

TabBar: `TabBarItem` gains an optional `ariaLabel` — an explicit accessible name for one tab. It is set as `aria-label` on the `role="tab"` element in the strip AND on the matching `role="menuitemradio"` row in the responsive collapsed switcher, so a badged tab can announce e.g. "Home, 3 new" in both places (the collapsed row's badge is aria-hidden, so the count was previously lost there). The visible label, the `Count` badge, the close button's `Close <label>` name and label-only typeahead are unchanged; without `ariaLabel` no `aria-label` attribute is rendered.
