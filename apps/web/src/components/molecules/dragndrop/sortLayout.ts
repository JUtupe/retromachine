/** Between the cards of a column, `gap-2`. */
export const CARD_GAP = 8;

/** Where a card is in the layout of its column, without its shift. */
export interface CardBox {
  id: string;
  top: number;
  bottom: number;
  /** Cards of a lower section are above the others; a card stays in its own. */
  section: number;
}

export interface DraggedCard {
  id: string;
  height: number;
  section: number;
}

/**
 * How a column looks during a drag. Its layout does not change until the drop:
 * the cards are only shifted, to close the place the dragged card was taken
 * from and to open a gap where it would land.
 */
export interface SortLayout {
  draggedCardId: string;
  /** By how much each card is moved from its place in the layout. */
  shifts: Map<string, number>;
  /** `null` when the card would land in another column. */
  gap: { top: number; height: number } | null;
}

/**
 * The gap of a card that has not been moved, `null` in another column. Like
 * every gap, it is counted in the cards without the dragged one.
 */
export const getHomeIndex = (cards: CardBox[], draggedId: string) => {
  const index = cards.findIndex(({ id }) => id === draggedId);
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
 * Which gap to open for the pointer. A card gives way once the pointer passes
 * its middle, counted where the user sees the card now, so with `gapIndex`
 * already open. It then moves away from the pointer, which is why the cards do
 * not flicker when the pointer stays at the middle of one.
 */
export const findGapIndex = (
  cards: CardBox[],
  dragged: DraggedCard,
  pointerY: number,
  gapIndex: number | null,
): number => {
  const homeIndex = getHomeIndex(cards, dragged.id);
  const others = cards.filter(({ id }) => id !== dragged.id);
  const index = others.filter(
    ({ top, bottom }, index) =>
      pointerY >
      (top + bottom) / 2 +
        getShift(index, dragged.height + CARD_GAP, homeIndex, gapIndex),
  ).length;

  const first = others.filter(({ section }) => section < dragged.section);
  const own = others.filter(({ section }) => section === dragged.section);
  return Math.min(Math.max(index, first.length), first.length + own.length);
};

/** The cards to drop between, `null` when the card is already there. */
export const getNeighbours = (
  cards: CardBox[],
  dragged: DraggedCard,
  gapIndex: number,
) => {
  if (gapIndex === getHomeIndex(cards, dragged.id)) return null;
  const others = cards.filter(({ id }) => id !== dragged.id);
  const getId = (card: CardBox | undefined) =>
    card && card.section === dragged.section ? card.id : null;
  return {
    previousCardId: getId(others[gapIndex - 1]),
    nextCardId: getId(others[gapIndex]),
  };
};

/** `emptyTop` is where the first card would be in a column without cards. */
export const getSortLayout = (
  cards: CardBox[],
  dragged: DraggedCard,
  gapIndex: number | null,
  emptyTop: number,
): SortLayout => {
  const size = dragged.height + CARD_GAP;
  const homeIndex = getHomeIndex(cards, dragged.id);
  const others = cards.filter(({ id }) => id !== dragged.id);
  const getGapTop = (gapIndex: number) => {
    const previous = others[gapIndex - 1];
    return previous
      ? previous.bottom +
          getShift(gapIndex - 1, size, homeIndex, gapIndex) +
          CARD_GAP
      : (cards[0]?.top ?? emptyTop);
  };

  return {
    draggedCardId: dragged.id,
    shifts: new Map(
      others.map(({ id }, index) => [
        id,
        getShift(index, size, homeIndex, gapIndex),
      ]),
    ),
    gap:
      gapIndex === null
        ? null
        : { top: getGapTop(gapIndex), height: dragged.height },
  };
};

export const isSameLayout = (a: SortLayout | null, b: SortLayout) =>
  a !== null &&
  a.draggedCardId === b.draggedCardId &&
  a.gap?.top === b.gap?.top &&
  a.gap?.height === b.gap?.height &&
  a.shifts.size === b.shifts.size &&
  [...b.shifts].every(([id, shift]) => a.shifts.get(id) === shift);
