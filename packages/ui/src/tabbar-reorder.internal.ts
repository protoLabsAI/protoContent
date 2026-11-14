import { arrayMove } from "@dnd-kit/sortable";

/** TabBar's drag-end reorder, extracted as a pure function so it is unit-testable without
 *  driving a full pointer drag through dnd-kit in a layout-less DOM.
 *
 *  Moves `activeId` into `overId`'s slot WITHIN the unpinned tabs only, then re-prefixes every
 *  pinned tab in its original `items` order. A pinned tab therefore can never move, and nothing
 *  can be dropped before it (its index is outside the sortable set entirely). Returns `null` when
 *  the move is a no-op — either id is not an unpinned tab, or it resolves to the same slot — so the
 *  caller can skip calling `onReorder`. With nothing pinned this is exactly `arrayMove(items, …)`.
 *
 *  Generic over the item shape (only `id` + optional `pinned` are read) to avoid a circular import
 *  with the `TabBarItem` type that lives in `./navigation`. */
export function reorderUnpinned<T extends { id: string; pinned?: boolean }>(
  items: T[],
  activeId: string,
  overId: string,
): T[] | null {
  const pinned = items.filter((t) => t.pinned);
  const rest = items.filter((t) => !t.pinned);
  const from = rest.findIndex((i) => i.id === activeId);
  const to = rest.findIndex((i) => i.id === overId);
  if (from < 0 || to < 0 || from === to) return null;
  return [...pinned, ...arrayMove(rest, from, to)];
}
