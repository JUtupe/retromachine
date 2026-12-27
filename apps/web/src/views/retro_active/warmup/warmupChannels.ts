import {
  WARMUP_GAMES,
  type WarmupGameId,
  type WarmupPlayer,
} from "shared/model/warmup/warmup";
import { i18n } from "@/i18n";

export type WarmupGesture =
  | "up-down"
  | "left-right"
  | "circle"
  | "tap"
  | "hold"
  | "follow";

type Result = Pick<WarmupPlayer, "score" | "state">;

/** The name, description and control are texts: `warmup:channels.<game id>`. */
export interface WarmupChannel {
  gesture: WarmupGesture;
  /** In the current language, so call it while rendering or drawing. */
  formatResult: (result: Result) => string;
}

const percentOrFinished =
  (gameId: "pump" | "baba-jaga" | "crank") =>
  ({ score, state }: Result) =>
    state === "finished"
      ? i18n.t(`warmup:channels.${gameId}.finished`)
      : `${Math.floor(score)}%`;

const counted =
  (gameId: "jump-rope" | "color-floor" | "pancakes" | "moles") =>
  ({ score }: Result) =>
    i18n.t(`warmup:channels.${gameId}.result`, { count: Math.round(score) });

export const WARMUP_CHANNELS: Record<WarmupGameId, WarmupChannel> = {
  pump: { gesture: "up-down", formatResult: percentOrFinished("pump") },
  "baba-jaga": {
    gesture: "hold",
    formatResult: percentOrFinished("baba-jaga"),
  },
  "jump-rope": { gesture: "tap", formatResult: counted("jump-rope") },
  "color-floor": { gesture: "follow", formatResult: counted("color-floor") },
  crank: { gesture: "circle", formatResult: percentOrFinished("crank") },
  pancakes: { gesture: "tap", formatResult: counted("pancakes") },
  coconuts: {
    gesture: "left-right",
    formatResult: ({ score }) =>
      i18n.t("warmup:channels.coconuts.result", {
        seconds: score.toLocaleString(i18n.language, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      }),
  },
  moles: { gesture: "tap", formatResult: counted("moles") },
};

/** Channel number on the TV, counted from 1. */
export const getChannelNumber = (gameId: WarmupGameId) =>
  WARMUP_GAMES.findIndex((game) => game.id === gameId) + 1;
