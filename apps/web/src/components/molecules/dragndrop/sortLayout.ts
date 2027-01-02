/** Between the items of a column, `gap-2`. */
export const ITEM_GAP = 8;

/** Where an item is in the layout of its column, without its shift. */
export interface ItemBox {
  id: string;
  top: number;
  bottom: number;
  /** Items of a lower section are above the others; an item stays in its own. */
  section: number;
  /**
   * How much of the height at the top, and at the bottom, makes room for the
   * dragged card. Between them it is dropped onto the item, so 0.5 is an item
   * that takes no cards, and 0 one that always does.
   */
  edge: number;
}

export interface DraggedItem {
  id: string;
  height: number;
  section: number;
  /** The item that a card is taken out of, `null` for a whole item. */
  parentId: string | null;
}

/** What the dragged card would do in this column if it was dropped now. */
export interface DropTarget {
  /** The gap that is open, counted in the items without the dragged one. */
  gapIndex: number | null;
  /** The item under the card. The gap waits, but nothing lands in it. */
  onItemId: string | null;
}

/**
 * How a column looks during a drag. Its layout does not change until the drop:
 * the items are only shifted, to close the place the dragged one was taken from
 * and to open a gap where it would land.
 */
export interface SortLayout {
  draggedId: string;
  /** The item that the card would join. */
  highlightedId: string | null;
  /** By how much each item is moved from its place in the layout. */
  shifts: Map<string, number>;
  /** `null` when the card would not land between the items of this column. */
  gap: { top: number; height: number } | null;
}

/** The gap of an item that has not been moved, `null` in another column. */
export const getHomeIndex = (items: ItemBox[], draggedId: string) => {
  const index = items.findIndex(({ id }) => id === draggedId);
  return index === -1 ? null : index;
};

const getShift = (
  index: number,
  size: number,
  homeIndex: number | null,
  gapIndex: number | null,
) =>
  (gapIndex !== null && index >= gapIndex ? size : 0) -
  (homeIndex !== null && index >= homeIndex ? size : 0);

/**
 * What the pointer is over, counted where the user sees the items now, so with
 * `gapIndex` already open. An item gives way once the pointer gets through to
 * its far edge. It then moves away from the pointer, which is why the items do
 * not flicker when the pointer stays there.
 */
export const findDropTarget = (
  items: ItemBox[],
  dragged: DraggedItem,
  pointerY: number,
  gapIndex: number | null,
): DropTarget => {
  const homeIndex = getHomeIndex(items, dragged.id);
  const others = items
    .filter(({ id }) => id !== dragged.id)
    .map((item, index) => {
      const shift = getShift(
        index,
        dragged.height + ITEM_GAP,
        homeIndex,
        gapIndex,
      );
      const edge = (item.bottom - item.top) * item.edge;
      return {
        ...item,
        // Between these two the card is dropped onto the item.
        from: item.top + shift + edge,
        to: item.bottom + shift - edge,
      };
    });

  const onItem = others.find(
    ({ from, to }) => pointerY > from && pointerY < to,
  );
  if (onItem) return { gapIndex, onItemId: onItem.id };

  const index = others.filter(({ from }) => pointerY > from).length;
  const first = others.filter(({ section }) => section < dragged.section);
  const own = others.filter(({ section }) => section === dragged.section);
  return {
    gapIndex: Math.min(
      Math.max(index, first.length),
      first.length + own.length,
    ),
    onItemId: null,
  };
};

/** The items to drop between, `null` when the card is already there. */
export const getNeighbours = (
  items: ItemBox[],
  dragged: DraggedItem,
  gapIndex: number,
) => {
  if (gapIndex === getHomeIndex(items, dragged.id)) return null;
  const others = items.filter(({ id }) => id !== dragged.id);
  const getId = (item: ItemBox | undefined) =>
    item && item.section === dragged.section ? item.id : null;
  return {
    previousId: getId(others[gapIndex - 1]),
    nextId: getId(others[gapIndex]),
  };
};

/** `emptyTop` is where the first item would be in a column without items. */
export const getSortLayout = (
  items: ItemBox[],
  dragged: DraggedItem,
  { gapIndex, onItemId }: DropTarget,
  emptyTop: number,
): SortLayout => {
  const size = dragged.height + ITEM_GAP;
  const homeIndex = getHomeIndex(items, dragged.id);
  const others = items.filter(({ id }) => id !== dragged.id);
  const getGapTop = (gapIndex: number) => {
    const previous = others[gapIndex - 1];
    return previous
      ? previous.bottom +
          getShift(gapIndex - 1, size, homeIndex, gapIndex) +
          ITEM_GAP
      : (items[0]?.top ?? emptyTop);
  };

  return {
    draggedId: dragged.id,
    highlightedId: onItemId === dragged.parentId ? null : onItemId,
    shifts: new Map(
      others.map(({ id }, index) => [
        id,
        getShift(index, size, homeIndex, gapIndex),
      ]),
    ),
    gap:
      gapIndex === null || onItemId !== null
        ? null
        : { top: getGapTop(gapIndex), height: dragged.height },
  };
};

export const isSameLayout = (a: SortLayout | null, b: SortLayout) =>
  a !== null &&
  a.draggedId === b.draggedId &&
  a.highlightedId === b.highlightedId &&
  a.gap?.top === b.gap?.top &&
  a.gap?.height === b.gap?.height &&
  a.shifts.size === b.shifts.size &&
  [...b.shifts].every(([id, shift]) => a.shifts.get(id) === shift);
