import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CardSuggestion } from "shared/model/retro/retroRoom.interface";
import { isCard } from "@/components/molecules/dragndrop/dragndrop";
import {
  advanceReveal,
  getShownSuggestions,
  type SuggestionReveal,
  startReveal,
} from "@/context/retro/suggestionReveal";

/** How long the cards are marked before the first of them moves. */
const MARK_MS = 500;
/** A bit longer than the move of a card. */
const MOVE_MS = 750;

/**
 * Suggestions as they should be on the board now. Those that come while the
 * user is in the room appear card by card, so that everyone can follow.
 */
export const useSuggestions = () => {
  const [suggestions, setSuggestions] = useState<CardSuggestion[]>([]);
  const [reveal, setReveal] = useState<SuggestionReveal | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  /** Null before the first state of the room, which is shown at once. */
  const knownIds = useRef<string[] | null>(null);
  const isMotionReduced = useReducedMotion();

  const receiveSuggestions = useCallback((received: CardSuggestion[]) => {
    const known = knownIds.current;
    const ids = received.map(({ id }) => id);
    knownIds.current = ids;
    setSuggestions(received);

    const added = known ? ids.filter((id) => !known.includes(id)) : [];
    if (added.length > 0) setReveal(startReveal(added));
    else if (ids.length === 0) setReveal(null);
  }, []);

  // A card must not move from under the pointer of the person who drags it.
  useEffect(
    () =>
      monitorForElements({
        canMonitor: ({ source }) => isCard(source.data),
        onDragStart: () => setIsDragging(true),
        onDrop: () => setIsDragging(false),
      }),
    [],
  );

  useEffect(() => {
    if (!reveal || isDragging) return;
    const delay = reveal.shown === 1 ? MARK_MS : MOVE_MS;
    const timeout = setTimeout(
      () => setReveal(advanceReveal(reveal, suggestions)),
      isMotionReduced ? 0 : delay,
    );
    return () => clearTimeout(timeout);
  }, [reveal, isDragging, suggestions, isMotionReduced]);

  const skipReveal = useCallback(() => setReveal(null), []);

  const shownSuggestions = useMemo(
    () => getShownSuggestions(suggestions, reveal),
    [suggestions, reveal],
  );

  return {
    suggestions: shownSuggestions,
    suggestionReveal: reveal,
    /** The cards that are coming together right now. */
    markedCardIds:
      suggestions.find(({ id }) => id === reveal?.queue[0])?.cardIds ?? [],
    receiveSuggestions,
    skipReveal,
  };
};
