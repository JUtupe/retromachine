import {
  WARMUP_GAMES,
  type WarmupGameId,
  type WarmupPlayer,
} from "shared/model/warmup/warmup";
import { pluralText } from "@/lib/pluralText";

export type WarmupGesture =
  | "up-down"
  | "left-right"
  | "circle"
  | "tap"
  | "hold"
  | "follow";

type Result = Pick<WarmupPlayer, "score" | "state">;

export interface WarmupChannel {
  name: string;
  description: string;
  /** What to do with the mouse or finger. */
  control: string;
  gesture: WarmupGesture;
  formatResult: (result: Result) => string;
}

const percentOr = (finished: string) => (result: Result) =>
  result.state === "finished" ? finished : `${Math.floor(result.score)}%`;

const counted =
  (one: string, few: string, other: string) =>
  ({ score }: Result) => {
    const count = Math.round(score);
    return `${count} ${pluralText(count, { one, few, other })}`;
  };

export const WARMUP_CHANNELS: Record<WarmupGameId, WarmupChannel> = {
  pump: {
    name: "Pompka",
    description: "Pompuj, aż balon pęknie.",
    control: "Trzymaj uchwyt i ruszaj góra-dół",
    gesture: "up-down",
    formatResult: percentOr("bum!"),
  },
  "baba-jaga": {
    name: "Baba Jaga patrzy",
    description: "Idź, gdy nie patrzy. Stój, gdy patrzy.",
    control: "Przytrzymaj, żeby iść",
    gesture: "hold",
    formatResult: percentOr("meta!"),
  },
  "jump-rope": {
    name: "Skakanka",
    description: "Lina kręci się coraz szybciej.",
    control: "Kliknij, żeby skoczyć",
    gesture: "tap",
    formatResult: counted("skok", "skoki", "skoków"),
  },
  "color-floor": {
    name: "Kolorowa podłoga",
    description: "Zdąż na kolor, zanim reszta zniknie.",
    control: "Ludzik biegnie za kursorem",
    gesture: "follow",
    formatResult: counted("runda", "rundy", "rund"),
  },
  crank: {
    name: "Korba",
    description: "Wyciągnij wiadro ze studni.",
    control: "Kręć korbą w kółko",
    gesture: "circle",
    formatResult: percentOr("wiadro!"),
  },
  pancakes: {
    name: "Naleśniki",
    description: "Ułóż najwyższą wieżę.",
    control: "Kliknij, żeby upuścić",
    gesture: "tap",
    formatResult: counted("naleśnik", "naleśniki", "naleśników"),
  },
  coconuts: {
    name: "Kokosy",
    description: "Uciekaj, gdy widzisz cień.",
    control: "Ruszaj w lewo i w prawo",
    gesture: "left-right",
    formatResult: ({ score }) => `${score.toFixed(1).replace(".", ",")} s`,
  },
  moles: {
    name: "Krety",
    description: "Wal w krety, oszczędzaj jeże.",
    control: "Klikaj w krety",
    gesture: "tap",
    formatResult: counted("punkt", "punkty", "punktów"),
  },
};

/** Channel number on the TV, counted from 1. */
export const getChannelNumber = (gameId: WarmupGameId) =>
  WARMUP_GAMES.findIndex((game) => game.id === gameId) + 1;
