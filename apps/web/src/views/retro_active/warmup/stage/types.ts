import type {
  WarmupPlayer,
  WarmupPlayerState,
} from "shared/model/warmup/warmup";
import type { Painter } from "./painter";
import type { Random } from "./random";

/** A person as seen on this screen. */
export interface StagePlayer extends Omit<WarmupPlayer, "userId"> {
  id: string;
  name: string;
  color: string;
  initials: string;
  initialsColor: string;
  avatar: HTMLImageElement | null;
  isMe: boolean;
  /** Seconds since this person dropped out. */
  outFor: number;
  /** Score change per second. */
  pace: number;
  isMoving: boolean;
  /** Phase of the steps, in radians. */
  stride: number;
}

export interface StagePointer {
  x: number;
  y: number;
  /** Mouse button, finger, space or enter held down. */
  isDown: boolean;
}

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

export interface GameContext {
  /** In the same order on every screen. */
  players: StagePlayer[];
  others: StagePlayer[];
  /** Null for someone who only watches. */
  me: StagePlayer | null;
  /** Only for what everyone has to see: each call moves the shared sequence. */
  random: Random;
  pointer: StagePointer;
}

/**
 * One minigame. It moves only `me`; the engine moves the others. Everything the
 * game throws at people has to follow from the shared `random` and `time`
 * (seconds since the start), so that all screens show the same.
 */
export interface Game {
  update?: (step: number, time: number) => void;
  /** `now` runs also before the start, for hints and idle animations. */
  draw: (painter: Painter, time: number, now: number) => void;
  onPress?: (time: number) => void;
  onDrag?: (deltaX: number, deltaY: number) => void;
  onArrow?: (key: ArrowKey) => void;
}

export type GameFactory = (context: GameContext) => Game;

export const isPlaying = (player: StagePlayer | null): player is StagePlayer =>
  player?.state === "playing";

/** Ends the game for `me` on this screen; the engine tells the others. */
export const leaveGame = (
  player: StagePlayer,
  state: Exclude<WarmupPlayerState, "playing">,
) => {
  player.state = state;
};
