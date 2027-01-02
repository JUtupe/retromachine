import type { CardMove } from "shared/model/retro/retro.events";

/** How long a card moved by somebody else is on its way. */
export const MOVE_DURATION = 350;

/** How long it is marked, counted from the start of the move. */
export const MARK_DURATION = MOVE_DURATION + 1500;

export interface RecentMove extends CardMove {
  /** Another one for every move, also of the same card. */
  id: string;
}

/** What a card was moved by. A later move of a card replaces the earlier one. */
export const addRecentMove = (
  moves: RecentMove[],
  move: RecentMove,
): RecentMove[] => [
  ...moves.filter(({ cardId }) => cardId !== move.cardId),
  move,
];

/** The moves that were not there before. */
export const getNewMoves = (
  before: RecentMove[],
  now: RecentMove[],
): RecentMove[] =>
  now.filter((move) => !before.some(({ id }) => id === move.id));

/** Readable next to the cards in the light and in the dark theme. */
const USER_COLORS = [
  "#c2562b",
  "#2f6fb0",
  "#7a4fa3",
  "#3f7d3a",
  "#b03a6b",
  "#8a6a10",
  "#1f7f86",
  "#8b3f34",
];

/** The same for everyone who looks, and different for people of one team. */
export const getUserColor = (userId: string, teamUserIds: string[]): string => {
  const index = teamUserIds.toSorted().indexOf(userId);
  return USER_COLORS[Math.max(index, 0) % USER_COLORS.length];
};

export interface Point {
  x: number;
  y: number;
}

/** Where the items and the cards in them are, by the ids of cards. */
export interface Places {
  items: Map<string, Point>;
  cards: Map<string, Point>;
}

export interface Shifts {
  items: Map<string, Point>;
  cards: Map<string, Point>;
}

const subtract = (a: Point, b: Point): Point => ({
  x: a.x - b.x,
  y: a.y - b.y,
});

const isMoved = ({ x, y }: Point) => Math.abs(x) >= 1 || Math.abs(y) >= 1;

/**
 * How far from its new place everything was. A card moves together with its
 * item, so its own shift is only what the item does not cover: when it joins
 * a group or leaves it.
 */
export const getShifts = (
  before: Places,
  now: Places,
  getItemId: (cardId: string) => string | undefined,
): Shifts => {
  const items = new Map<string, Point>();
  for (const [id, place] of now.items) {
    // A card taken out of a group was not an item yet.
    const from = before.items.get(id) ?? before.cards.get(id);
    const shift = from && subtract(from, place);
    if (shift && isMoved(shift)) items.set(id, shift);
  }

  const cards = new Map<string, Point>();
  for (const [id, place] of now.cards) {
    const from = before.cards.get(id);
    if (!from) continue;
    const ofItem = items.get(getItemId(id) ?? "") ?? { x: 0, y: 0 };
    const shift = subtract(subtract(from, place), ofItem);
    if (isMoved(shift)) cards.set(id, shift);
  }
  return { items, cards };
};
