import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { Fragment, isValidElement, useCallback, useEffect, useId, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cx } from "./internal";
import { EditableText } from "./forms";
import { Count } from "./primitives";
import { MenuItem, MenuLabel, MenuSeparator, MenuSub } from "./menu";
import { NavigationMenu, RadioGroup, RadioItem, RenameMenuItem, useEditorHandoff } from "./navigation-menu.internal";
import { reorderUnpinned } from "./tabbar-reorder.internal";

/** Recommended shape for a nav item's badge ({@link TabItem.badge} / {@link TabBarItem.badge}):
 *  a RAW number or short string (e.g. `3` or `"New"`) — never a `<Count>` element, which the nav
 *  components add themselves. A documentation alias only; the fields stay typed `ReactNode`, so
 *  this is non-breaking and never narrows `badge`. */
export type NavBadgeValue = string | number;

export type TabItem = {
  id: string;
  label: ReactNode;
  /** Leading icon (e.g. a Lucide glyph). */
  icon?: ReactNode;
  /** Trailing badge / count — pass the RAW value (a {@link NavBadgeValue}: a number or short
   *  string, e.g. `3` or `"New"` for an unread inbox count), NEVER a `<Count>` element. `Tabs`
   *  and `SideNav` wrap it in {@link Count} themselves in the expanded strip/rail, and their
   *  collapsed responsive switcher menu renders the same raw value in each radio row's
   *  aria-hidden `.pl-menu__badge` slot — so passing a `<Count>` here would nest a pill inside a
   *  pill. Stays `ReactNode` for back-compat; `NavBadgeValue` is the recommended shape. */
  badge?: ReactNode;
  disabled?: boolean;
  locked?: boolean;
};

// ── Responsive collapse switcher (shared by Tabs + SideNav, protoContent#609 ds-o0k) ──
// Both components collapse their strip/rail to the SAME quiet ghost trigger + themed radio
// DS Menu the responsive TabBar (ds-z33) uses, in place of the native <select>. Tabs/SideNav
// expose no per-item handlers, so the menu is radio-only — no management section, no rename
// editor/handoff (unlike TabBar). The private radio composition owns all keyboard/roving-focus/
// typeahead/selection + the scoped-theme portal; this only wires slots, classes and names.

/** Plain primary text from a possibly-rich label `ReactNode` — used ONLY for a radio row's
 *  typeahead `textValue`, so matching never depends on a badge/check/icon (decorative) nor on
 *  render output. It reads strings/numbers, flattens arrays, descends through transparent
 *  `Fragment` wrappers and into intrinsic (host-tagged) elements' children; a function/class
 *  element (opaque content) is NEVER evaluated and yields no text, so the caller falls back to
 *  the item's stable `id`. (The ghost trigger's accessible name is deliberately NOT derived from
 *  this — it is composed with `aria-labelledby` from the label React actually renders, see
 *  `NavCollapsedSwitcher`, so it stays correct even for an opaque/Fragment label.) */
function navPrimaryText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(navPrimaryText).join("");
  if (isValidElement(node)) {
    // A Fragment is a transparent wrapper (no component to invoke) — descend into its children.
    if (node.type === Fragment) return navPrimaryText((node.props as { children?: ReactNode }).children);
    // Only intrinsic elements (a string tag like "span"/"strong") are otherwise safe to read;
    // never invoke a component to "see" its output.
    return typeof node.type === "string" ? navPrimaryText((node.props as { children?: ReactNode }).children) : "";
  }
  return "";
}

/** One collapsed-switcher radio row, shared by responsive Tabs + SideNav. Preserves the item's
 *  icon + badge slots, adds an SVG lock for a `locked` row (the collapsed menu uses the SVG,
 *  never the expanded strip's 🔒 emoji), and refuses a `disabled` OR `locked` row exactly as the
 *  old <select> did. Typeahead `textValue` is the label's primary text (`navPrimaryText`) with an
 *  `id` fallback for opaque content; the row's accessible name is its label slot alone (icon +
 *  badge are aria-hidden). */
function NavSwitcherItem({ item }: { item: TabItem }) {
  const textValue = navPrimaryText(item.label).trim() || item.id;
  // The trailing (aria-hidden) badge slot carries any existing badge plus the collapsed lock
  // glyph; both are decorative and excluded from the accessible name + typeahead.
  const badge = item.locked ? (
    <>
      {item.badge}
      <svg
        className="pl-nav-switcher__lock"
        viewBox="0 0 24 24"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    </>
  ) : (
    item.badge
  );
  return (
    <RadioItem value={item.id} textValue={textValue} icon={item.icon} badge={badge} disabled={item.disabled || item.locked}>
      {item.label}
    </RadioItem>
  );
}

/** The collapsed ghost trigger + radio NavigationMenu, shared by responsive Tabs + SideNav.
 *  `prefix` scopes the per-component BEM classes (`pl-tabs__switcher*` / `pl-sidenav__switcher*`);
 *  `children` are the `RadioItem` rows (and, for grouped SideNav, `MenuLabel` headings) that fill
 *  the single radio group. The trigger shows the active item's icon + CSS-ellipsized label + a
 *  fixed down chevron. Its accessible name is composed with `aria-labelledby` from the VISIBLE
 *  label node React actually renders (so the browser-computed name CONTAINS the on-screen label —
 *  WCAG 2.5.3 Label in Name — even for an opaque component or a Fragment, neither of which we may
 *  execute to read text from) followed by a visually-hidden context span carrying the menu label
 *  (WCAG 4.1.2). The icon + caret are `aria-hidden` and excluded from the name. With no active
 *  item the label span itself shows the context, so it is referenced alone (no duplicated word).
 *  The menu surface + group keep `menuLabel` as their own distinct name. */
function NavCollapsedSwitcher({
  prefix,
  menuClassName,
  menuLabel,
  active,
  activeItem,
  onSelect,
  children,
}: {
  prefix: string;
  menuClassName: string;
  menuLabel: string;
  active: string;
  activeItem?: TabItem;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  // Two stable ids wire the trigger's accessible name to the DOM it ACTUALLY renders rather than
  // to a string guessed from the label node (which can't see inside an opaque component without
  // executing it — forbidden): aria-labelledby → the visible label span, then the context span.
  const labelId = useId();
  const contextId = useId();
  const labelledBy = activeItem ? `${labelId} ${contextId}` : labelId;
  const trigger = (
    <button type="button" className={`${prefix}__switcher`} aria-labelledby={labelledBy}>
      {activeItem?.icon != null && (
        <span className={`${prefix}__switcher-icon`} aria-hidden>
          {activeItem.icon}
        </span>
      )}
      <span className={`${prefix}__switcher-label`} id={labelId}>
        {activeItem ? activeItem.label : menuLabel}
      </span>
      {activeItem && (
        <span className="pl-nav-switcher__context" id={contextId}>
          {menuLabel}
        </span>
      )}
      <svg
        className={`${prefix}__switcher-caret`}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M4 6l4 4 4-4" />
      </svg>
    </button>
  );
  return (
    <NavigationMenu label={menuLabel} trigger={trigger} className={menuClassName}>
      <RadioGroup label={menuLabel} value={active} onValueChange={onSelect}>
        {children}
      </RadioGroup>
    </NavigationMenu>
  );
}

/** A horizontal tab strip with optional icon/badge slots + disabled/locked
 *  support (gated workflows). Pass `variant="segmented"` for a pill-style
 *  mode toggle (binary/few-way scope switcher, not a section nav). */
export function Tabs({
  items,
  active,
  onSelect,
  variant = "default",
  responsive = false,
  attached = false,
  ariaLabel,
}: {
  items: TabItem[];
  active: string;
  onSelect: (id: string) => void;
  /** `"default"` — underline tab strip (section nav).
   *  `"segmented"` — pill toggle (mode/scope switcher, e.g. Host | Workspace). */
  variant?: "default" | "segmented";
  /** Collapse the strip to a quiet ghost trigger that opens a themed DS `Menu` (radio rows that
   *  switch the active tab) when the Tabs' *container* is narrow (a CSS container query — responds
   *  to its own width, not the viewport, so it works inside a narrow panel/split). Opt-in;
   *  non-responsive output is unchanged. */
  responsive?: boolean;
  /** Fuse the strip onto the panel directly below it — the standard tabbed-surface
   *  layout (AppShell tabbed column). The strip becomes a top-radiused `bg-raised`
   *  card with a border on every side but the bottom, and its immediate next sibling
   *  (the panel) loses its own top border and top radii so the two read as one
   *  surface. Opt-in; omitting it leaves output unchanged. */
  attached?: boolean;
  /** Accessible name for the tablist + the collapsed select. */
  ariaLabel?: string;
}) {
  const isSegmented = variant === "segmented";
  const strip = (
    <div
      className={cx(
        "pl-tabs",
        isSegmented && "pl-tabs--segmented",
        // When responsive the wrap is the root that sits next to the panel, so the
        // fused-surface class lands there instead (below) — not on the inner strip.
        attached && !responsive && "pl-tabs--attached",
      )}
      role={isSegmented ? "group" : "tablist"}
      aria-label={ariaLabel}
    >
      {items.map((t) => (
        <button
          key={t.id}
          role={isSegmented ? undefined : "tab"}
          type="button"
          aria-selected={isSegmented ? undefined : t.id === active}
          aria-pressed={isSegmented ? t.id === active : undefined}
          className={cx(
            isSegmented ? "pl-seg" : "pl-tab",
            t.id === active && (isSegmented ? "pl-seg--active" : "pl-tab--active"),
          )}
          disabled={t.disabled}
          onClick={() => onSelect(t.id)}
        >
          {t.icon != null && (
            <span className={isSegmented ? "pl-seg__icon" : "pl-tab__icon"} aria-hidden>
              {t.icon}
            </span>
          )}
          <span className={isSegmented ? "pl-seg__label" : "pl-tab__label"}>{t.label}</span>
          {!isSegmented && t.badge != null && <Count>{t.badge}</Count>}
          {!isSegmented && t.locked ? (
            <span className="pl-tab__lock" aria-hidden>
              🔒
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
  if (!responsive) return strip;
  // Collapsed branch (container narrower than the 30rem threshold): the same quiet ghost trigger +
  // themed radio DS Menu the responsive TabBar uses, in place of the OS <select>. Radix owns roving
  // focus / typeahead / Enter-Space-Esc-Home-End / selection + focus restoration to the trigger.
  // Tabs has no per-item handlers, so the menu is radio-only — no management section.
  const menuLabel = ariaLabel ?? "Select tab";
  const activeTab = items.find((t) => t.id === active);
  return (
    <div className={cx("pl-tabs-wrap pl-tabs-wrap--responsive", attached && "pl-tabs--attached")}>
      {strip}
      <div className="pl-tabs__collapsed">
        <NavCollapsedSwitcher
          prefix="pl-tabs"
          menuClassName="pl-tabs__menu"
          menuLabel={menuLabel}
          active={active}
          activeItem={activeTab}
          onSelect={onSelect}
        >
          {items.map((t) => (
            <NavSwitcherItem key={t.id} item={t} />
          ))}
        </NavCollapsedSwitcher>
      </div>
    </div>
  );
}

/** A SideNav section reuses TabItem's slots verbatim — `icon`/`badge`/`disabled`/
 *  `locked` behave the same, just stacked vertically. */
export type SideNavItem = TabItem;

/** A labeled cluster of SideNav sections (e.g. "Workspace" over its 11 rows). The
 *  `label` is an optional uppercase eyebrow; omit it for an unlabeled cluster. */
export type SideNavGroup = {
  label?: ReactNode;
  items: SideNavItem[];
};

/** Vertical section navigation — the settings-IA pattern (macOS System Settings,
 *  VS Code, Linear): an icon+label rail down the side, one row per section, the
 *  selected section rendered in the panel beside it. The vertical sibling of
 *  `Tabs`: same controlled API (`active` + `onSelect`), same `TabItem` slots; the
 *  app owns the panel and any persistence.
 *
 *  Pass flat `items`, or `groups` for labeled clusters (`groups` wins if both are
 *  given). `header` pins content above the rail — e.g. a `Tabs variant="segmented"`
 *  scope toggle. With `responsive` the rail collapses to a quiet ghost trigger that opens a
 *  themed DS `Menu` (radio rows that switch the active section) when its *container* is narrow
 *  (a CSS container query — its own width, not the viewport, so it collapses inside a narrow
 *  column), the same idiom as responsive `Tabs`. `collapsed` forces that compact picker at any
 *  width (see its prop doc) and wins over `responsive`. */
export function SideNav({
  items,
  groups,
  active,
  onSelect,
  header,
  responsive = false,
  collapsed = false,
  fit = "fill",
  ariaLabel,
  className,
}: {
  /** Flat section list. Use this *or* `groups` — `groups` takes precedence. */
  items?: SideNavItem[];
  /** Sections split into labeled clusters. Takes precedence over `items`. */
  groups?: SideNavGroup[];
  active: string;
  onSelect: (id: string) => void;
  /** Pinned above the rail — e.g. a segmented scope toggle (Host / App | Workspace). */
  header?: ReactNode;
  /** Collapse the rail to a quiet ghost trigger that opens a themed DS `Menu` when its
   *  *container* is narrow (a CSS container query — responds to its own width, not the
   *  viewport). Opt-in. */
  responsive?: boolean;
  /** Always show the compact picker (ghost trigger + radio Menu), regardless of container
   *  width. For layouts with no section rail. Wins over `responsive` when both are set. */
  collapsed?: boolean;
  /** How the collapsed switcher trigger sizes itself. `"fill"` (default) stretches the ghost
   *  trigger across its container — today's behaviour. `"content"` makes it hug its label (icon ·
   *  label · chevron), for wide headers where a full-width bar would push the chevron far from the
   *  label; the label still ellipsizes when the container is narrower than it. Only affects the
   *  collapsed picker (`collapsed`, or `responsive` below its threshold). */
  fit?: "fill" | "content";
  /** Accessible name for the rail + the collapsed switcher. Required: SideNav is
   *  primary section navigation, so the tablist must always be named (stricter
   *  than `Tabs`' optional label, which often sits in an already-labeled panel). */
  ariaLabel: string;
  className?: string;
}) {
  const flat = groups ? groups.flatMap((g) => g.items) : (items ?? []);
  const renderItem = (item: SideNavItem) => (
    <button
      key={item.id}
      role="tab"
      type="button"
      aria-selected={item.id === active}
      className={cx("pl-sidenav__item", item.id === active && "pl-sidenav__item--active")}
      disabled={item.disabled}
      onClick={() => onSelect(item.id)}
    >
      {item.icon != null && (
        <span className="pl-sidenav__icon" aria-hidden>
          {item.icon}
        </span>
      )}
      <span className="pl-sidenav__label">{item.label}</span>
      {item.badge != null && <Count>{item.badge}</Count>}
      {item.locked ? (
        <span className="pl-sidenav__lock" aria-hidden>
          🔒
        </span>
      ) : null}
    </button>
  );
  // The collapsed branch: the same ghost trigger + themed radio DS Menu as responsive Tabs/TabBar,
  // in place of the OS <select>. The pinned `header` above stays put; the rail's group headings are
  // preserved as MenuLabel section headings inside the single radio group (flat items render
  // ungrouped). SideNav has no per-item handlers, so the menu is radio-only. Shared verbatim by the
  // `responsive` collapse (shown only under the 15rem container query) and by `collapsed` (forced at
  // every width) — one source, not duplicated.
  const collapsedSwitcher = (
    <div className="pl-sidenav__collapsed">
      <NavCollapsedSwitcher
        prefix="pl-sidenav"
        menuClassName="pl-sidenav__menu"
        menuLabel={ariaLabel}
        active={active}
        activeItem={flat.find((item) => item.id === active)}
        onSelect={onSelect}
      >
        {groups
          ? groups.map((g, i) => (
              <Fragment key={i}>
                {g.label != null && <MenuLabel>{g.label}</MenuLabel>}
                {g.items.map((item) => (
                  <NavSwitcherItem key={item.id} item={item} />
                ))}
              </Fragment>
            ))
          : flat.map((item) => <NavSwitcherItem key={item.id} item={item} />)}
      </NavCollapsedSwitcher>
    </div>
  );
  return (
    <div
      className={cx(
        "pl-sidenav-wrap",
        // `collapsed` wins: when set we force the picker at every width and never arm the
        // responsive container query (so the two modifiers are mutually exclusive on the wrap).
        collapsed && "pl-sidenav-wrap--collapsed",
        responsive && !collapsed && "pl-sidenav-wrap--responsive",
        fit === "content" && "pl-sidenav-wrap--fit-content",
        className,
      )}
    >
      {header != null && <div className="pl-sidenav__header">{header}</div>}
      {!collapsed && (
        <div className="pl-sidenav" role="tablist" aria-orientation="vertical" aria-label={ariaLabel}>
          {groups
            ? groups.map((g, i) => (
                <div className="pl-sidenav__group" key={i}>
                  {g.label != null && <div className="pl-sidenav__group-label">{g.label}</div>}
                  {g.items.map(renderItem)}
                </div>
              ))
            : flat.map(renderItem)}
        </div>
      )}
      {(responsive || collapsed) && collapsedSwitcher}
    </div>
  );
}

export type TabBarItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Trailing badge / count — pass the RAW value (a {@link NavBadgeValue}: a number or short
   *  string, e.g. `3` or `"New"`), NEVER a `<Count>` element. `TabBar` wraps it in {@link Count}
   *  itself in the expanded tab strip, and its collapsed responsive switcher menu renders the
   *  same raw value in each radio row's aria-hidden `.pl-menu__badge` slot — so passing a
   *  `<Count>` here would nest a pill inside a pill. Stays `ReactNode` for back-compat;
   *  `NavBadgeValue` is the recommended shape. */
  badge?: ReactNode;
  /** Fixed tab: always rendered first (before every unpinned item, in the order pinned items
   *  appear in `items`), followed by a divider. It has no close ✕, ignores double-click rename,
   *  is never draggable and is never a drop target, and is left out of the collapsed menu's
   *  Manage section. It still selects, takes `icon` and `badge`, and fires `onTabContextMenu`. */
  pinned?: boolean;
  /** Accessible name for this tab. Overrides the name built from label + badge, in the strip
   *  AND in the collapsed menu's radio row. Include the badge meaning yourself
   *  (e.g. 'Home, 3 new'). */
  ariaLabel?: string;
};

// Sortable wiring handed to a tab when drag-to-reorder is enabled.
type SortableTabBits = {
  setNodeRef: (el: HTMLElement | null) => void;
  listeners: ReturnType<typeof useSortable>["listeners"];
  style: CSSProperties;
  isDragging: boolean;
};

/** Render-prop wrapper that isolates the `useSortable` hook (so the tab markup
 *  stays a single shared render). `disabled` turns drag off — e.g. while a tab is
 *  mid-rename. */
function SortableTab({
  id,
  disabled,
  children,
}: {
  id: string;
  disabled: boolean;
  children: (bits: SortableTabBits) => ReactNode;
}) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <>
      {children({
        setNodeRef,
        listeners,
        style: { transform: CSS.Translate.toString(transform), transition },
        isDragging,
      })}
    </>
  );
}

// Is `el` in a currently-VISIBLE branch? The responsive TabBar's collapsed ghost trigger and
// its expanded tab strip are mutually exclusive — a container query toggles each branch's
// `display` — so when a rename ends we restore focus to whichever branch is actually on screen
// now (across a resize that swapped them). Walk ancestors for `display:none` / `visibility:hidden`
// rather than trusting `offsetParent` (null for position:fixed too). In a layout-less test DOM
// with no stylesheet attached nothing computes to "none", so the first candidate wins — matching
// the collapsed state those tests exercise.
function isNavControlVisible(el: HTMLElement): boolean {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const cs = typeof getComputedStyle === "function" ? getComputedStyle(n) : null;
    if (cs && (cs.display === "none" || cs.visibility === "hidden")) return false;
  }
  return true;
}

/** Browser-style session tabs: closable, inline-renamable, with an add-new "+".
 *  Every interaction callback is optional — absence hides its affordance, so with
 *  just `items`/`activeId`/`onSelect` it degrades to a plain tab strip. Pass
 *  `onClose` for per-tab ✕, `onRename` to enable double-click-to-edit, `onAdd` for
 *  the trailing "+", `onReorder` to enable drag-to-reorder, `onTabContextMenu` for a
 *  per-tab right-click menu (id-addressed).
 *
 *  `onReorder` opt-in: when set, tabs become draggable (pointer drag; reorder
 *  fires `onReorder(next)` with the new item order). Drag is suppressed on the
 *  close ✕ and while a tab is mid-rename. Keyboard select (Enter/Space) is
 *  preserved — keyboard-driven reordering is not wired here (follow-up). */
export function TabBar({
  items,
  activeId,
  onSelect,
  onClose,
  onRename,
  onAdd,
  addDisabled = false,
  addDisabledLabel,
  onReorder,
  onTabContextMenu,
  addLabel = "New tab",
  responsive = false,
  ariaLabel,
}: {
  items: TabBarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose?: (id: string) => void;
  onRename?: (id: string, label: string) => void;
  onAdd?: () => void;
  /** Dim the "+" and refuse the click. For hosts where adding is sometimes a no-op —
   *  e.g. a chat tab strip that reuses an existing blank tab instead of creating a
   *  duplicate, where an enabled "+" would read as a dead control. */
  addDisabled?: boolean;
  /** Tooltip while `addDisabled` — say WHY it's unavailable. Falls back to `addLabel`. */
  addDisabledLabel?: string;
  /** Enable drag-to-reorder; called with the reordered items on drop. */
  onReorder?: (next: TabBarItem[]) => void;
  /** Right-click on a tab — wire to a DS `Menu` (New / Rename / Close / Close-others).
   *  id-addressed, so no DOM sniffing to recover which tab was clicked. Additive. */
  onTabContextMenu?: (id: string, e: ReactMouseEvent) => void;
  addLabel?: string;
  /** Collapse the strip to a quiet ghost trigger that opens a themed DS `Menu` (+ the add
   *  "+") when the TabBar's *container* is narrow (a CSS container query — its own width,
   *  not the viewport, so it works in a narrow panel/split). The menu's radio rows switch
   *  the active session; a per-session management section (outside the radio group) keeps
   *  Rename/Close available wherever their callbacks exist — they no longer degrade away,
   *  unlike the earlier `<select>` collapse. Opt-in; non-responsive output is unchanged. */
  responsive?: boolean;
  ariaLabel?: string;
}) {
  // Which tab is mid-rename; the inline editor itself is the shared EditableText.
  const [editingId, setEditingId] = useState<string | null>(null);
  // WHERE that rename started, so exactly one editor mounts and it mounts in the right place:
  // "strip" — a double-click on a tab → the inline EditableText inside that tab (both the
  // non-responsive strip and the responsive EXPANDED strip); "menu" — the collapsed switcher's
  // "Rename…" row → the single shared editor outside both responsive branches.
  const [editOrigin, setEditOrigin] = useState<"strip" | "menu" | null>(null);
  const stopEditing = useCallback(() => {
    setEditingId(null);
    setEditOrigin(null);
  }, []);
  // Partition into fixed `pinned` tabs and the ordinary `rest`, each in stable `items` order.
  // Pinned tabs render first, then a divider, then the rest; they never close/rename/drag and
  // stay out of the collapsed Manage section. With nothing pinned, `rest` is every item in its
  // original order, so every render path below is byte-identical to the pre-pinned output.
  const pinned = items.filter((t) => t.pinned);
  const rest = items.filter((t) => !t.pinned);
  // Pointer-only sensor — keeps the existing Enter/Space keyboard-select handler
  // intact (a keyboard sensor would shadow it). 5px slop so a click still selects.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    // Reorder within the unpinned set only, keeping every pinned tab first in its original order
    // (see reorderUnpinned) — so a pinned tab can never move and nothing drops before it. With
    // nothing pinned this is exactly `arrayMove(items, from, to)`.
    const next = reorderUnpinned(items, String(active.id), String(over.id));
    if (next) onReorder?.(next);
  };

  // Close-autofocus handoff shared by the collapsed switcher's rename row and the single
  // external editor below (menu-origin renames only — a strip-origin rename edits in place). On an explicit rename the menu suppresses its return-to-trigger
  // autofocus for exactly one close and hands focus to the editor once it mounts (the private
  // navigation-menu composition owns the mechanism). Created unconditionally (hooks rule); it
  // is only wired up on the responsive path and is an inert no-op otherwise.
  const handoff = useEditorHandoff();
  // Exactly ONE rename editor at a time. A rename started from the collapsed menu mounts the
  // shared editor OUTSIDE the menu and keyed to editingId — never one per hidden responsive
  // branch (that would double-mount and fight over autofocus). An effect registers its input as
  // the handoff target so focus lands on it post-mount, deterministically (no
  // requestAnimationFrame guess); it also survives the expanded↔collapsed resize swap because it
  // sits outside both branches. A strip-origin rename never mounts the shared editor (its inline
  // input autofocuses itself), so it registers no handoff target.
  const editorWrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!responsive) return;
    if (editingId == null || editOrigin === "strip") {
      handoff.registerTarget(null);
      return;
    }
    const input = editorWrapRef.current?.querySelector("input") ?? null;
    handoff.registerTarget(input ? { focus: () => input.focus() } : null);
    return () => handoff.registerTarget(null);
  }, [responsive, editingId, editOrigin, handoff]);

  // Close-autofocus covers menu→editor; this covers editor→navigation. When an in-progress
  // rename ends, the editor unmounts — if it still held focus, focus would fall to <body>
  // (WCAG 2.4.3/2.4.7). We restore it to a surviving, VISIBLE nav control. `restoreFocusRef`
  // is the one-shot intent: armed only when the editor actually owned focus at the end, so a
  // deliberate blur to another control is never stolen back.
  const wrapRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef(false);
  // Strip-origin (double-click, responsive) rename bookkeeping. `stripEditTabRef` is the
  // `.pl-tabbar__tab` element being renamed in place (it survives the rename — same key);
  // `restoreTabRef` is the one-shot "return focus to that tab" intent, armed only when the inline
  // editor still held focus as the rename ended.
  const stripEditTabRef = useRef<HTMLElement | null>(null);
  const restoreTabRef = useRef<HTMLElement | null>(null);
  const restoreNavFocus = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    // Collapsed ghost trigger first, else the active tab in the expanded strip, else its first
    // tab — whichever branch the container query currently shows (resize-safe). Fall back to the
    // first present candidate if none reports visible (e.g. a layout-less environment).
    const candidates = [
      wrap.querySelector<HTMLElement>(".pl-tabbar__collapsed .pl-tabbar__switcher"),
      wrap.querySelector<HTMLElement>(".pl-tabbar .pl-tabbar__tab--active"),
      wrap.querySelector<HTMLElement>(".pl-tabbar .pl-tabbar__tab"),
    ];
    const target = candidates.find((el) => el != null && isNavControlVisible(el)) ?? candidates.find((el) => el != null);
    target?.focus();
  }, []);
  useEffect(() => {
    if (!responsive) return;
    // The edited session was removed out from under the editor (a reconciliation unmount — no
    // onEditingChange fires). Clear the stale editingId so re-adding that id can't resurrect the
    // editor, and arm a restore if the unmount ORPHANED focus — i.e. the focused node is gone
    // (moved to <body>, or left dangling on the detached input). If the user had deliberately
    // moved focus to another still-connected control, leave it be (don't steal it back).
    if (editingId != null && !items.some((t) => t.id === editingId)) {
      if (typeof document !== "undefined") {
        const ae = document.activeElement;
        const orphaned = ae == null || ae === document.body || !document.body.contains(ae);
        if (orphaned) restoreFocusRef.current = true;
      }
      restoreTabRef.current = null;
      stopEditing();
      return;
    }
    if (editingId == null) {
      // A strip-origin rename just ended with focus still in its inline editor → hand focus back
      // to the edited tab itself now that the input has unmounted. If that tab is gone or no
      // longer on screen, fall back to a visible nav control instead.
      const tab = restoreTabRef.current;
      restoreTabRef.current = null;
      stripEditTabRef.current = null;
      if (tab) {
        if (tab.isConnected && isNavControlVisible(tab)) tab.focus();
        else restoreFocusRef.current = true;
      }
    }
    // A rename just ended with a restore owed → focus a surviving visible nav control now that
    // the editor has unmounted. Deterministic (post-commit effect), no requestAnimationFrame.
    if (editingId == null && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      restoreNavFocus();
    }
  }, [responsive, editingId, items, restoreNavFocus, stopEditing]);
  // End an in-progress MENU-origin rename (Enter/Escape/blur via EditableText's onEditingChange). Arm the
  // focus restore ONLY while focus still rests inside the editor — Enter/Escape keep it there,
  // whereas a deliberate blur has already moved activeElement onto the clicked/focused control,
  // which we must not steal back.
  const endEditing = () => {
    restoreFocusRef.current =
      typeof document !== "undefined" && (editorWrapRef.current?.contains(document.activeElement) ?? false);
    stopEditing();
  };
  // Is the tab being renamed in place still on screen? False once the container query has
  // swapped the expanded strip out for the collapsed switcher mid-rename.
  const stripEditVisible = () => {
    const tab = stripEditTabRef.current;
    return tab != null && tab.isConnected && isNavControlVisible(tab);
  };
  // End an in-progress STRIP-origin rename on the responsive path (Enter/Escape/blur via the
  // inline EditableText's onEditingChange, or the strip being hidden by a resize). Same rule as
  // `endEditing`: focus is only restored if the inline editor still owned it — a deliberate blur
  // to another control is never stolen back. While the tab is visible the restore target is the
  // edited tab itself; if the strip has been hidden, it is whichever nav control is visible now
  // (hiding the strip may already have dropped focus to <body>, which counts as editor-owned).
  const endStripEditing = useCallback(() => {
    const tab = stripEditTabRef.current;
    const ae = typeof document !== "undefined" ? document.activeElement : null;
    const inEditor = tab != null && ae != null && ae !== tab && tab.contains(ae);
    if (tab != null && tab.isConnected && isNavControlVisible(tab)) {
      restoreTabRef.current = inEditor ? tab : null;
    } else {
      restoreTabRef.current = null;
      const orphaned =
        typeof document !== "undefined" && (ae == null || ae === document.body || !document.body.contains(ae));
      restoreFocusRef.current = inEditor || orphaned;
    }
    stopEditing();
  }, [stopEditing]);
  // Resize mid-rename (strip origin only — the shared menu-origin editor sits outside both
  // branches and simply survives). If the container query swaps the expanded strip out from
  // under an in-place rename, end it WITHOUT committing and move focus to the visible nav
  // control. Observed only while such a rename is active; environments without ResizeObserver
  // skip this entirely.
  useEffect(() => {
    if (!responsive || editOrigin !== "strip" || editingId == null) return;
    if (typeof ResizeObserver === "undefined") return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const observer = new ResizeObserver(() => {
      const tab = stripEditTabRef.current;
      if (tab != null && tab.isConnected && isNavControlVisible(tab)) return;
      endStripEditing();
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [responsive, editOrigin, editingId, endStripEditing]);

  const addButton = onAdd && (
    <button
      type="button"
      className="pl-iconbtn pl-tabbar__add"
      aria-label={addLabel}
      title={addDisabled ? addDisabledLabel ?? addLabel : addLabel}
      disabled={addDisabled}
      onClick={onAdd}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );

  // One tab. `drag` carries the sortable wiring when reorder is enabled (null
  // otherwise); the markup is identical either way. `inlineEdit` renders the inline
  // EditableText in place of the label while this tab is mid-rename — always true for the
  // non-responsive strip. The responsive expanded strip passes false and edits in place only
  // for a rename that STARTED in the strip (double-click → `editOrigin === "strip"`); a rename
  // started from the collapsed menu belongs to the single shared editor below, so the two
  // branches never double-mount an editor.
  const renderTab = (t: TabBarItem, drag: SortableTabBits | null, inlineEdit: boolean) => (
    <div
      key={t.id}
      ref={drag?.setNodeRef}
      role="tab"
      tabIndex={0}
      aria-selected={t.id === activeId}
      aria-label={t.ariaLabel}
      className={cx(
        "pl-tabbar__tab",
        t.id === activeId && "pl-tabbar__tab--active",
        t.pinned && "pl-tabbar__tab--pinned",
        drag?.isDragging && "pl-tabbar__tab--dragging",
      )}
      style={drag?.style}
      onClick={() => editingId !== t.id && onSelect(t.id)}
      onDoubleClick={(e) => {
        if (t.pinned || !onRename) return;
        if (responsive) {
          stripEditTabRef.current = e.currentTarget;
          restoreTabRef.current = null;
        }
        setEditingId(t.id);
        setEditOrigin("strip");
      }}
      onContextMenu={onTabContextMenu ? (e) => onTabContextMenu(t.id, e) : undefined}
      onKeyDown={(e) => {
        if (editingId === t.id) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(t.id);
        }
      }}
      {...(drag?.listeners ?? {})}
    >
      {t.icon != null && (
        <span className="pl-tabbar__icon" aria-hidden>
          {t.icon}
        </span>
      )}
      {(inlineEdit || editOrigin === "strip") && editingId === t.id ? (
        <EditableText
          editing
          value={t.label}
          aria-label="Rename tab"
          onCommit={(v) => {
            // Responsive: a blur caused by the strip being hidden mid-rename (resize) must not
            // commit — that rename ends without saving.
            if (responsive && !stripEditVisible()) return;
            onRename?.(t.id, v);
          }}
          onEditingChange={(e) => {
            if (e) return;
            if (responsive) endStripEditing();
            else stopEditing();
          }}
        />
      ) : (
        <span className="pl-tabbar__label">{t.label}</span>
      )}
      {t.badge != null && <Count>{t.badge}</Count>}
      {onClose && !t.pinned && editingId !== t.id && (
        <button
          type="button"
          className="pl-iconbtn pl-tabbar__close"
          aria-label={`Close ${t.label}`}
          // Stop the press from starting a drag (so ✕ stays a plain click).
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClose(t.id);
          }}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );

  // The horizontal strip. `inlineEdit` is passed straight through to each tab; the
  // non-responsive strip always keeps the inline rename editor; the responsive expanded strip
  // passes false and renames in place only for a double-click (strip origin), deferring to the
  // shared editor (below) for a menu-origin rename so a rename is never mounted twice.
  const renderStrip = (inlineEdit: boolean) => {
    // Pinned tabs always render plainly (never sortable) before the rest; only `rest` becomes
    // the SortableContext when reorder is on, so a pinned tab is neither draggable nor a drop
    // target. The divider sits between the two groups only when both are non-empty.
    const pinnedEls = pinned.map((t) => renderTab(t, null, inlineEdit));
    const divider =
      pinned.length > 0 && rest.length > 0 ? (
        <span key="__pinned-divider" className="pl-tabbar__divider" aria-hidden="true" />
      ) : null;
    const restEls = onReorder
      ? rest.map((t) => (
          <SortableTab key={t.id} id={t.id} disabled={editingId === t.id}>
            {(drag) => renderTab(t, drag, inlineEdit)}
          </SortableTab>
        ))
      : rest.map((t) => renderTab(t, null, inlineEdit));
    return (
      <div className={cx("pl-tabbar", onReorder && "pl-tabbar--sortable")} role="tablist" aria-label={ariaLabel}>
        {pinnedEls}
        {divider}
        {onReorder ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={rest.map((i) => i.id)} strategy={horizontalListSortingStrategy}>
              {restEls}
            </SortableContext>
          </DndContext>
        ) : (
          restEls
        )}
        {addButton}
      </div>
    );
  };
  if (!responsive) return renderStrip(true);

  // Collapsed branch (container narrower than the 26rem threshold): a quiet ghost trigger
  // showing the active session — icon, an ellipsized label, and a fixed down chevron — that
  // opens a themed DS Menu instead of the OS <select>. Radio rows switch the active tab
  // (Radix owns roving focus / typeahead / Enter-Space-Esc-Home-End and closes on select);
  // a management section OUTSIDE the radio group renames/closes a session without selecting
  // it. The existing add "+" stays beside the trigger.
  const menuLabel = ariaLabel ?? "Select tab";
  const activeTab = items.find((t) => t.id === activeId);
  // Radio rows list pinned tabs first (same partition order as the strip); the Manage section
  // only ever lists unpinned tabs. Omit Manage entirely when no unpinned tab can be managed —
  // either no rename/close callback, or nothing unpinned to act on.
  const switcherItems = [...pinned, ...rest];
  const canManage = Boolean(onRename || onClose) && rest.length > 0;
  // Accessible name for the ghost trigger. The button visibly shows the active session's label
  // (CSS-ellipsized, but the FULL string is in the DOM), so the computed name must CONTAIN that
  // visible text — WCAG 2.5.3 Label in Name — not replace it with the bare menu label. Put the
  // active label first (so speech input "click <label>" matches the on-screen text), then the
  // menu's context so the control is self-describing (WCAG 4.1.2). With no active session, fall
  // back to the context label alone. The menu surface + radio group keep `menuLabel` as their
  // own name, so that group/menu label stays meaningful and distinct from the trigger's.
  const triggerName = activeTab ? `${activeTab.label}, ${menuLabel}` : menuLabel;
  const switcherTrigger = (
    <button type="button" className="pl-tabbar__switcher" aria-label={triggerName}>
      {activeTab?.icon != null && (
        <span className="pl-tabbar__switcher-icon" aria-hidden>
          {activeTab.icon}
        </span>
      )}
      <span className="pl-tabbar__switcher-label">{activeTab ? activeTab.label : menuLabel}</span>
      <svg className="pl-tabbar__switcher-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 6l4 4 4-4" />
      </svg>
    </button>
  );
  const switcherMenu = (
    <NavigationMenu label={menuLabel} trigger={switcherTrigger} handoff={handoff} className="pl-tabbar__menu">
      <RadioGroup label={menuLabel} value={activeId} onValueChange={onSelect}>
        {switcherItems.map((t) => (
          <RadioItem key={t.id} value={t.id} textValue={t.label} icon={t.icon} badge={t.badge} ariaLabel={t.ariaLabel}>
            {t.label}
          </RadioItem>
        ))}
      </RadioGroup>
      {canManage && (
        <>
          <MenuSeparator />
          <MenuLabel>Manage</MenuLabel>
          {rest.map((t) => (
            // Per-session Actions submenu — ordinary management rows, OUTSIDE the radio
            // group, so acting on a background session never changes the selection. Each
            // affordance renders only where its callback exists.
            <MenuSub key={t.id} label={t.label}>
              {onRename && (
                <RenameMenuItem
                  handoff={handoff}
                  icon={
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  }
                  onSelect={() => {
                    restoreTabRef.current = null;
                    setEditingId(t.id);
                    setEditOrigin("menu");
                  }}
                >
                  Rename…
                </RenameMenuItem>
              )}
              {onClose && (
                <MenuItem
                  destructive
                  icon={
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  }
                  onSelect={() => onClose(t.id)}
                >
                  Close
                </MenuItem>
              )}
            </MenuSub>
          ))}
        </>
      )}
    </NavigationMenu>
  );
  // One shared rename editor for MENU-origin renames, mounted OUTSIDE the menu and keyed to
  // editingId — present for whichever branch is visible, so it survives a resize mid-rename and
  // is never double-mounted across the hidden expanded/collapsed branches. Renders nothing
  // unless a still-present session is being renamed (safe against item removal while editing),
  // and nothing for a strip-origin rename — that one edits in place inside its tab.
  const editingTab =
    editingId != null && editOrigin !== "strip" ? items.find((t) => t.id === editingId) : undefined;
  return (
    <div className="pl-tabbar-wrap pl-tabbar-wrap--responsive" ref={wrapRef}>
      {renderStrip(false)}
      <div className="pl-tabbar__collapsed">
        {switcherMenu}
        {addButton}
      </div>
      {editingTab && (
        <div className="pl-tabbar__editor" ref={editorWrapRef}>
          <EditableText
            editing
            value={editingTab.label}
            aria-label="Rename tab"
            onCommit={(v) => onRename?.(editingTab.id, v)}
            onEditingChange={(e) => {
              if (!e) endEditing();
            }}
          />
        </div>
      )}
    </div>
  );
}

/** A horizontal kanban board. Wrap BoardColumn children. */
export function Board({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-board", className)} {...rest} />;
}

export function BoardColumn({ title, count, children }: { title: ReactNode; count?: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-board-col">
      <div className="pl-board-col__head">
        <span>{title}</span>
        {count != null ? <span className="pl-board-col__count">{count}</span> : null}
      </div>
      <div className="pl-board-col__body">{children}</div>
    </div>
  );
}

export function BoardCard({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cx("pl-board-card", className)} {...rest} />;
}

/** Dense operator-console panel header — title + optional kicker eyebrow +
 *  right-aligned actions slot. `compact` tightens it for nested/secondary
 *  panels. The most-used console composite. */
export function PanelHeader({
  title,
  kicker,
  actions,
  compact,
  className,
}: {
  title: ReactNode;
  kicker?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("pl-panel-header", compact && "pl-panel-header--compact", className)}>
      <div className="pl-panel-header__titles">
        {kicker != null && <div className="pl-panel-header__kicker">{kicker}</div>}
        <h2 className="pl-panel-header__title">{title}</h2>
      </div>
      {actions != null && <div className="pl-panel-header__actions">{actions}</div>}
    </div>
  );
}

/** Vertical disclosure stack. Wrap AccordionItem children. */
export function Accordion({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-accordion", className)} {...rest} />;
}

/** One collapsible section. Uncontrolled via `defaultOpen`, or controlled via
 *  `open` + `onOpenChange`. */
export function AccordionItem({
  title,
  children,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  disabled,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const id = useId();
  const toggle = () => {
    if (disabled) return;
    onOpenChange?.(!open);
    if (openProp === undefined) setOpenState(!open);
  };
  return (
    <div className={cx("pl-accordion__item", open && "pl-accordion__item--open", className)}>
      <button
        type="button"
        id={`${id}-trigger`}
        className="pl-accordion__trigger"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        disabled={disabled}
        onClick={toggle}
      >
        <span className="pl-accordion__title">{title}</span>
        <svg className="pl-accordion__chevron" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 4l4 4-4 4" />
        </svg>
      </button>
      {open && (
        <div id={`${id}-panel`} className="pl-accordion__panel" role="region" aria-labelledby={`${id}-trigger`}>
          {children}
        </div>
      )}
    </div>
  );
}
