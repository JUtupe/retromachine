import type { Vote } from "./retroRoom.interface";

type GroupableCard = { id: string; parentCardId?: string | null };

/** Cards the team votes on and discusses together. */
export interface Topic<T extends GroupableCard> {
  /** The id of the leading card. */
  id: string;
  /** The leading card first. */
  cards: T[];
  /** Votes for the topic, whichever of its cards they were given to. */
  votes: Vote[];
}

/**
 * Cards by topic, in the order of their leading cards. A card whose parent is
 * gone (deleted card, removed author) stands on its own, so none is dropped.
 */
export const getTopics = <T extends GroupableCard>(
  cards: T[],
  votes: Vote[] = [],
): Topic<T>[] => {
  const leadingIds = new Set(
    cards.filter((card) => !card.parentCardId).map((card) => card.id),
  );
  const isLeading = (card: T) =>
    !card.parentCardId || !leadingIds.has(card.parentCardId);

  return cards.filter(isLeading).map((leading) => {
    const topicCards = [
      leading,
      ...cards.filter(
        (card) => !isLeading(card) && card.parentCardId === leading.id,
      ),
    ];
    const cardIds = new Set(topicCards.map((card) => card.id));

    return {
      id: leading.id,
      cards: topicCards,
      votes: votes.filter((vote) => cardIds.has(vote.parentCardId)),
    };
  });
};

/** Topics in the order of the discussion: the most voted first. */
export const rankTopics = <T extends GroupableCard>(
  topics: Topic<T>[],
): Topic<T>[] => [...topics].sort((a, b) => b.votes.length - a.votes.length);
