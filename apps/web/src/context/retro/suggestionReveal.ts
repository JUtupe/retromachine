import type { CardSuggestion } from "shared/model/retro/retroRoom.interface";

/** New suggestions come onto the board one card at a time. */
export interface SuggestionReveal {
  /** The suggestions that are not fully shown, the current one first. */
  queue: string[];
  /** Cards of the current suggestion that are together; 1 is only marked. */
  shown: number;
  total: number;
}

export const startReveal = (ids: string[]): SuggestionReveal | null =>
  ids.length > 0 ? { queue: ids, shown: 1, total: ids.length } : null;

export const advanceReveal = (
  reveal: SuggestionReveal,
  suggestions: CardSuggestion[],
): SuggestionReveal | null => {
  const [currentId, ...rest] = reveal.queue;
  const current = suggestions.find(({ id }) => id === currentId);
  if (current && reveal.shown < current.cardIds.length) {
    return { ...reveal, shown: reveal.shown + 1 };
  }
  // The team could have decided about some of them in the meantime.
  const queue = rest.filter((id) => suggestions.some((it) => it.id === id));
  return queue.length > 0 ? { ...reveal, queue, shown: 1 } : null;
};

/** The suggestions with the cards that have already come. */
export const getShownSuggestions = (
  suggestions: CardSuggestion[],
  reveal: SuggestionReveal | null,
): CardSuggestion[] =>
  suggestions.flatMap((suggestion) => {
    const position = reveal?.queue.indexOf(suggestion.id) ?? -1;
    if (!reveal || position === -1) return [suggestion];
    if (position > 0 || reveal.shown < 2) return [];
    return [
      { ...suggestion, cardIds: suggestion.cardIds.slice(0, reveal.shown) },
    ];
  });
