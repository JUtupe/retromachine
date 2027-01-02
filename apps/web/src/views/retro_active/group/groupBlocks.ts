import type {
  Card,
  CardSuggestion,
} from "shared/model/retro/retroRoom.interface";
import { getTopics } from "shared/model/retro/topics";

/** What is on the list of a column: a topic, or cards suggested as one. */
export interface GroupBlock {
  id: string;
  cards: Card[];
  suggestion: CardSuggestion | null;
}

/** Suggested cards come up to the first of them; all others keep their place. */
export const getGroupBlocks = (
  cards: Card[],
  suggestions: CardSuggestion[],
): GroupBlock[] => {
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const suggestionOf = new Map(
    suggestions.flatMap((suggestion) =>
      suggestion.cardIds.map((cardId) => [cardId, suggestion]),
    ),
  );

  return getTopics(cards).flatMap<GroupBlock>((topic) => {
    const suggestion = suggestionOf.get(topic.id);
    if (!suggestion) {
      return [{ id: topic.id, cards: topic.cards, suggestion: null }];
    }
    if (suggestion.cardIds[0] !== topic.id) return [];
    return [
      {
        id: suggestion.id,
        cards: suggestion.cardIds.flatMap((id) => cardsById.get(id) ?? []),
        suggestion,
      },
    ];
  });
};
