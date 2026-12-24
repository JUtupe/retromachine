export type WarmupGameId =
  | "pump"
  | "baba-jaga"
  | "jump-rope"
  | "color-floor"
  | "crank"
  | "pancakes"
  | "coconuts"
  | "moles";

/**
 * How a round ends:
 * - race: the first person to finish wins,
 * - survival: the last person standing wins,
 * - timed: the best score when the time is up wins.
 */
export type WarmupGameMode = "race" | "survival" | "timed";

export interface WarmupGame {
  id: WarmupGameId;
  mode: WarmupGameMode;
  /** Length of a timed round; the longest a race or survival round may take. */
  durationMs: number;
}

/** All games, in the order of the TV channels (channel 1 is the first one). */
export const WARMUP_GAMES: readonly WarmupGame[] = [
  { id: "pump", mode: "race", durationMs: 60_000 },
  { id: "baba-jaga", mode: "race", durationMs: 60_000 },
  { id: "jump-rope", mode: "survival", durationMs: 60_000 },
  { id: "color-floor", mode: "survival", durationMs: 60_000 },
  { id: "crank", mode: "race", durationMs: 60_000 },
  { id: "pancakes", mode: "timed", durationMs: 16_000 },
  { id: "coconuts", mode: "survival", durationMs: 40_000 },
  { id: "moles", mode: "timed", durationMs: 16_000 },
];

/** How long the TV flips through the channels before it stops. */
export const WARMUP_DRAW_MS = 4500;

export type WarmupSelection =
  | { mode: "none" }
  | { mode: "selected"; gameId: WarmupGameId }
  | { mode: "deferred-random" };

/** The game is unknown while "pending" and known in every other status. */
export type WarmupStatus =
  | "pending"
  | "drawing"
  | "revealed"
  | "playing"
  | "finished";

export type WarmupPlayerState = "playing" | "out" | "finished";

export interface WarmupPlayer {
  userId: string;
  state: WarmupPlayerState;
  /** Meaning depends on the game (percent, jumps, points…); higher is better. */
  score: number;
  /** Place on the screen, 0-1, in games where people move around. */
  x: number;
  y: number;
}

export interface WarmupRound {
  id: string;
  /** Everyone gets the same coconuts, moles and colours from the same seed. */
  seed: number;
  /** Server time at which the countdown ends and the game starts. */
  startsAt: number;
  players: WarmupPlayer[];
}

export interface WarmupState {
  status: WarmupStatus;
  gameId: WarmupGameId | null;
  /** Server time at which the draw stops on `gameId`. */
  drawEndsAt: number | null;
  /** The one game each person crossed out of the draw, by user id. */
  skippedGames: Record<string, WarmupGameId>;
  round: WarmupRound | null;
}

export const isWarmupGameId = (value: unknown): value is WarmupGameId =>
  WARMUP_GAMES.some((game) => game.id === value);
