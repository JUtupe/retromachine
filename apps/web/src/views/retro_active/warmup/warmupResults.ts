import type { WarmupPlayer } from "shared/model/warmup/warmup";
import { i18n } from "@/i18n";

export type Ranked<T> = T & { place: number };

type Rankable = Pick<WarmupPlayer, "score" | "state">;

const isBetter = (a: Rankable, b: Rankable) => {
  if ((a.state === "out") !== (b.state === "out")) return b.state === "out";
  return a.score > b.score;
};

/** Best first; people with the same result share a place. */
export const rankPlayers = <T extends Rankable>(players: T[]): Ranked<T>[] =>
  players
    .map((player) => ({
      ...player,
      place: 1 + players.filter((other) => isBetter(other, player)).length,
    }))
    .sort((a, b) => a.place - b.place);

/** In the current language, so call it while rendering or drawing. */
export const getWinnerText = (
  ranked: { place: number; name: string; isMe: boolean }[],
) => {
  const winners = ranked.filter(({ place }) => place === 1);
  if (ranked.length < 2) return i18n.t("warmup:winner.noRivals");
  if (winners.length > 1) return i18n.t("warmup:winner.tie");
  const [winner] = winners;
  return winner.isMe
    ? i18n.t("warmup:winner.me")
    : i18n.t("warmup:winner.player", { name: winner.name });
};
