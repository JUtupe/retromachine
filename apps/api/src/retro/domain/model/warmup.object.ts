import { randomInt, randomUUID as uuid } from "node:crypto";
import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import {
  WARMUP_DRAW_MS,
  WARMUP_GAMES,
  type WarmupGame,
  type WarmupGameId,
  type WarmupPlayer,
  type WarmupRound,
  type WarmupState,
} from "shared/model/warmup/warmup";

/** From the start command to the first move: the hint and the 3-2-1 countdown. */
export const COUNTDOWN_MS = 4000;
/** Someone who sends nothing for this long has left or closed the laptop. */
export const IDLE_TIMEOUT_MS = 5000;
/** For results still on their way when the time runs out. */
const DEADLINE_GRACE_MS = 3000;
/** Lets two people who fall at the same moment share the first place. */
const LAST_STANDING_GRACE_MS = 600;
const CHECK_INTERVAL_MS = 1000;

export const createWarmupState = (
  gameId: WarmupGameId | null = null,
): WarmupState => ({
  status: gameId ? "revealed" : "pending",
  gameId,
  drawEndsAt: null,
  skippedGames: {},
  round: null,
});

const isPlaying = (player: WarmupPlayer) => player.state === "playing";

/**
 * The warmup of one retro: which game was drawn and who is winning. The games
 * themselves run in the browsers; the server decides when a round is over.
 */
export class Warmup {
  /** Last message of each player in the current round; not saved. */
  private lastMessages = new Map<string, { seq: number; at: number }>();
  /** When a survival round came down to one person; not saved. */
  private lastStandingSince: number | null = null;

  constructor(private readonly state: WarmupState) {}

  toState(): WarmupState {
    return this.state;
  }

  get isPlaying(): boolean {
    return this.state.status === "playing";
  }

  get progress(): { roundId: string; players: WarmupPlayer[] } | null {
    const { round } = this.state;
    return round && { roundId: round.id, players: round.players };
  }

  startDraw(now = Date.now()): boolean {
    if (this.isBusy()) return false;

    const others = WARMUP_GAMES.filter(({ id }) => id !== this.state.gameId);
    const skipped = new Set(Object.values(this.state.skippedGames));
    const wanted = others.filter(({ id }) => !skipped.has(id));
    const pool = wanted.length > 0 ? wanted : others;

    this.state.gameId = pool[randomInt(pool.length)].id;
    this.state.status = "drawing";
    this.state.drawEndsAt = now + WARMUP_DRAW_MS;
    this.state.round = null;
    return true;
  }

  toggleSkip(userId: string, gameId: WarmupGameId): boolean {
    if (this.isBusy()) return false;

    const { [userId]: skipped, ...others } = this.state.skippedGames;
    this.state.skippedGames =
      skipped === gameId ? others : { ...others, [userId]: gameId };
    return true;
  }

  startGame(userIds: string[], now = Date.now()): boolean {
    if (this.isBusy() || !this.state.gameId || userIds.length === 0) {
      return false;
    }

    this.state.status = "playing";
    this.state.round = {
      id: uuid(),
      seed: randomInt(2 ** 31),
      startsAt: now + COUNTDOWN_MS,
      players: userIds.map((userId) => ({
        userId,
        state: "playing",
        score: 0,
        x: 0,
        y: 0,
      })),
    };
    this.lastMessages.clear();
    this.lastStandingSince = null;
    return true;
  }

  recordProgress(
    userId: string,
    progress: WarmupProgressCommand,
    now = Date.now(),
  ): boolean {
    const round = this.playedRound();
    const player = round?.players.find((item) => item.userId === userId);
    const lastSeq = this.lastMessages.get(userId)?.seq ?? -1;
    if (
      !round ||
      !player ||
      !isPlaying(player) ||
      progress.roundId !== round.id ||
      progress.seq <= lastSeq
    ) {
      return false;
    }

    this.lastMessages.set(userId, { seq: progress.seq, at: now });
    player.state = progress.state;
    player.score = progress.score;
    player.x = progress.x;
    player.y = progress.y;
    return true;
  }

  /** Does what is due by `now`; true when it changed the state. */
  advance(now = Date.now()): boolean {
    if (this.state.status === "drawing") {
      if (now < (this.state.drawEndsAt ?? now)) return false;
      this.reveal();
      return true;
    }

    const round = this.playedRound();
    if (!round) return false;

    const hasIdlePlayers = this.markIdlePlayersOut(round, now);
    if (!this.isRoundOver(round, now)) return hasIdlePlayers;
    this.state.status = "finished";
    return true;
  }

  /** How long to wait before the next `advance`; null when nothing is pending. */
  getAdvanceDelay(now = Date.now()): number | null {
    if (this.state.status === "drawing") {
      return Math.max(1, (this.state.drawEndsAt ?? now) - now);
    }
    if (!this.isPlaying) return null;
    if (this.lastStandingSince === null) return CHECK_INTERVAL_MS;
    return Math.max(1, this.lastStandingSince + LAST_STANDING_GRACE_MS - now);
  }

  /** The team moves on to the retro: an unfinished round has no winner. */
  leave() {
    if (!this.isBusy()) return;
    this.state.round = null;
    this.reveal();
  }

  private reveal() {
    this.state.status = "revealed";
    this.state.drawEndsAt = null;
  }

  private isBusy(): boolean {
    return this.state.status === "drawing" || this.isPlaying;
  }

  private playedRound(): WarmupRound | null {
    return this.isPlaying ? this.state.round : null;
  }

  private markIdlePlayersOut(round: WarmupRound, now: number): boolean {
    const idle = round.players.filter((player) => {
      // A restarted server has no messages yet, only the old start time.
      const last = this.lastMessages.get(player.userId);
      if (!last) this.lastMessages.set(player.userId, { seq: -1, at: now });
      const seenAt = Math.max(last?.at ?? now, round.startsAt);
      return isPlaying(player) && now - seenAt > IDLE_TIMEOUT_MS;
    });
    for (const player of idle) player.state = "out";
    return idle.length > 0;
  }

  private isRoundOver(round: WarmupRound, now: number): boolean {
    const { mode, durationMs } = this.currentGame();
    if (now >= round.startsAt + durationMs + DEADLINE_GRACE_MS) return true;
    if (
      mode === "race" &&
      round.players.some(({ state }) => state === "finished")
    ) {
      return true;
    }

    const playing = round.players.filter(isPlaying).length;
    if (playing === 0) return true;
    if (mode !== "survival" || playing > 1 || round.players.length === 1) {
      return false;
    }
    this.lastStandingSince ??= now;
    return now - this.lastStandingSince >= LAST_STANDING_GRACE_MS;
  }

  private currentGame(): WarmupGame {
    const game = WARMUP_GAMES.find(({ id }) => id === this.state.gameId);
    if (!game) throw new Error("The warmup has no game");
    return game;
  }
}
