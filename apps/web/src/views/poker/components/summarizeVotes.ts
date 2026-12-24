import type { PokerCard } from "shared/model/poker/poker.types";

export type VoteSummary = {
  /** Most frequent cards, lowest first; more than one when they tie. */
  topCards: PokerCard[];
  /** Everybody who voted picked the same card. */
  agreed: boolean;
  /** Only for decks made of numbers. */
  average: number | null;
  range: { min: PokerCard; max: PokerCard } | null;
  /** Lowest and highest cards apart from the winner: worth asking about. */
  outliers: ReadonlySet<PokerCard>;
};

/**
 * The deck decides what "lowest" and "highest" mean: the values when all its
 * cards are numbers, otherwise the order of the cards (XS, S, M, …).
 */
export const summarizeVotes = (
  cards: PokerCard[],
  deckCards: PokerCard[],
): VoteSummary | null => {
  if (cards.length === 0) return null;

  const scale = deckCards.filter(isOnScale);
  const isNumeric = scale.every((card) => Number.isFinite(toNumber(card)));
  const ranks = new Map(
    scale.map((card, index) => [card, isNumeric ? toNumber(card) : index]),
  );

  const ranked = cards
    .flatMap((card) => {
      const rank = ranks.get(card);
      return rank === undefined ? [] : [{ card, rank }];
    })
    .sort((a, b) => a.rank - b.rank);
  const other = cards.filter((card) => !ranks.has(card));

  // Counted in ascending order, so that ties read "4 i 8", not "8 i 4".
  const counts = new Map<PokerCard, number>();
  for (const card of [...ranked.map(({ card }) => card), ...other]) {
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }

  const topCount = Math.max(...counts.values());
  const topCards = [...counts.keys()].filter(
    (card) => counts.get(card) === topCount,
  );

  const min = ranked.at(0)?.card;
  const max = ranked.at(-1)?.card;
  const range =
    min !== undefined && max !== undefined && min !== max ? { min, max } : null;

  const winner = topCards.length === 1 ? topCards[0] : undefined;
  const outliers = range
    ? [range.min, range.max].filter((card) => card !== winner)
    : [];

  return {
    topCards,
    agreed: counts.size === 1,
    average:
      isNumeric && ranked.length > 0
        ? ranked.reduce((sum, { rank }) => sum + rank, 0) / ranked.length
        : null,
    range,
    // Marking every card on the table would point at nobody.
    outliers: new Set(outliers.length === counts.size ? [] : outliers),
  };
};

/** "?", "∞" or "☕" say something else than an estimate. */
const isOnScale = (card: PokerCard) => /[\p{L}\p{N}]/u.test(card);

/** Understands "0,5" and "½" too, both common on planning poker cards. */
const toNumber = (card: PokerCard) =>
  Number(card.replace(",", ".").replace(/^1\/2$|½$/, ".5"));
