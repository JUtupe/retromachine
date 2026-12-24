import {
  getNextStage,
  getPreviousStage,
  isRoomState,
} from "shared/model/retro/stages";
import type { RetroRoom } from "../domain/model/retroRoom.object";

/** Ending a retrospective uses the separate close-room command. */
export const canTransition = (
  room: Pick<RetroRoom, "roomState" | "warmup" | "cards">,
  next: unknown,
): boolean => {
  if (!isRoomState(next)) return false;
  if (next === getPreviousStage(room.roomState, !!room.warmup)) return true;

  // The warmup comes before the cards; every later stage needs some.
  return (
    next === getNextStage(room.roomState) &&
    (room.roomState === "warmup" || room.cards.length > 0)
  );
};
