import type { PokerCard } from "shared/model/poker/poker.types";

export type VoteSummary = {
  /** Most frequent cards; more than one when they tie. */
  topCards: PokerCard[];
  /** Everybody who voted picked the same card. */
  agreed: boolean;
  /** Only for decks with numbers. */
  average: number | null;
  range: { min: PokerCard; max: PokerCard } | null;
  /** Lowest and highest cards apart from the winner: worth asking about. */
  outliers: ReadonlySet<PokerCard>;
};

export const summarizeVotes = (cards: PokerCard[]): VoteSummary | null => {
  if (cards.length === 0) return null;

  const votes = cards.map((card) => ({
    card,
    value: Number(card.replace(",", ".")),
  }));
  const numeric = votes
    .filter(({ value }) => Number.isFinite(value))
    .sort((a, b) => a.value - b.value);
  const other = votes.filter(({ value }) => !Number.isFinite(value));

  // Counted in ascending order, so that ties read "4 i 8", not "8 i 4".
  const counts = new Map<PokerCard, number>();
  for (const { card } of [...numeric, ...other]) {
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }

  const topCount = Math.max(...counts.values());
  const topCards = [...counts.keys()].filter(
    (card) => counts.get(card) === topCount,
  );

  const min = numeric.at(0);
  const max = numeric.at(-1);
  const hasSpread = min && max && min.value !== max.value;

  const winner = topCards.length === 1 ? topCards[0] : undefined;
  const outliers = hasSpread
    ? [min.card, max.card].filter((card) => card !== winner)
    : [];

  return {
    topCards,
    agreed: counts.size === 1,
    average:
      numeric.length > 0
        ? numeric.reduce((sum, { value }) => sum + value, 0) / numeric.length
        : null,
    range: hasSpread ? { min: min.card, max: max.card } : null,
    // Marking every card on the table would point at nobody.
    outliers: new Set(outliers.length === counts.size ? [] : outliers),
  };
};
