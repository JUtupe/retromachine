import { Retrospective } from "generated/prisma/client";
import { RetroResponse, RetroStats } from "shared/model/retro/retro.response";
import { getTopics } from "shared/model/retro/topics";
import { readSavedRoom } from "../domain/retro-archive";

const toRetroStats = (roomState: unknown): RetroStats | null => {
  const room = readSavedRoom(roomState);
  if (!room) return null;

  return {
    cards: room.cards.length,
    topics: getTopics(room.cards).length,
    votes: room.votes.length,
    authors: new Set(room.cards.map((card) => card.authorId).filter(Boolean))
      .size,
  };
};

export const toRetroResponse = (retro: Retrospective): RetroResponse => {
  return {
    id: retro.id,
    team_id: retro.team_id,
    date: retro.date,
    is_running: retro.is_running,
    stats: toRetroStats(retro.room_state),
  };
};
