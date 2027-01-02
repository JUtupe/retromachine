/** Between the cards of a column, `gap-2`. */
const CARD_GAP = 8;

interface CardBox {
  id: string;
  top: number;
  bottom: number;
}

export interface DropSlot {
  previousCardId: string | null;
  nextCardId: string | null;
  /** Where to draw the line, `null` when there are no cards to draw it between. */
  lineY: number | null;
}

/**
 * The place between `cards` that is the closest to the pointer, also when the
 * pointer is in a gap or under the last card. `null` when the dragged card is
 * already there.
 */
export const findDropSlot = (
  cards: CardBox[],
  draggedId: string,
  pointerY: number,
): DropSlot | null => {
  const others = cards.filter(({ id }) => id !== draggedId);
  const index = others.filter(
    ({ top, bottom }) => pointerY > (top + bottom) / 2,
  ).length;
  if (index === cards.findIndex(({ id }) => id === draggedId)) return null;

  const previous = others[index - 1];
  const next = others[index];
  return {
    previousCardId: previous?.id ?? null,
    nextCardId: next?.id ?? null,
    lineY: next
      ? next.top - CARD_GAP / 2
      : previous
        ? previous.bottom + CARD_GAP / 2
        : null,
  };
};
