import { useCallback, useEffect, useRef, useState } from "react";
import type { CardMove } from "shared/model/retro/retro.events";
import {
  addRecentMove,
  MARK_DURATION,
  type RecentMove,
} from "@/components/molecules/card_motion/movement";
import { uuidv4 } from "@/lib/uuid";

/**
 * Cards that others have just moved, for `CardMotion`. Add a move together
 * with the new order of the cards, so that both show in one render.
 */
export const useRecentMoves = (myUserId: string | undefined) => {
  const [recentMoves, setRecentMoves] = useState<RecentMove[]>([]);
  const timeouts = useRef(new Set<number>());

  useEffect(() => {
    const pending = timeouts.current;
    return () => {
      for (const timeout of pending) window.clearTimeout(timeout);
      pending.clear();
    };
  }, []);

  const addMove = useCallback(
    ({ cardId, userId }: CardMove) => {
      if (userId === myUserId) return;
      const id = uuidv4();
      setRecentMoves((moves) => addRecentMove(moves, { id, cardId, userId }));
      const timeout = window.setTimeout(() => {
        timeouts.current.delete(timeout);
        setRecentMoves((moves) => moves.filter((move) => move.id !== id));
      }, MARK_DURATION);
      timeouts.current.add(timeout);
    },
    [myUserId],
  );

  return { recentMoves, addMove };
};
