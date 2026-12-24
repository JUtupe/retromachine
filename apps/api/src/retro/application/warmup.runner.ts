import { Injectable, Logger } from "@nestjs/common";
import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import type { WarmupProgressEvent } from "shared/model/retro/retro.events";
import type { WarmupGameId } from "shared/model/warmup/warmup";
import type { RetroRoom } from "../domain/model/retroRoom.object";

/** Moves of all players go out together, this often. */
export const PROGRESS_INTERVAL_MS = 150;

export interface WarmupOutput {
  /** Saves the room and sends its new state to everyone in it. */
  syncRoom: (room: RetroRoom) => Promise<void>;
  sendProgress: (room: RetroRoom, progress: WarmupProgressEvent) => void;
}

/**
 * Keeps the warmups of all rooms going: ends draws and rounds in time, also when
 * nobody sends anything, and passes on the moves of the players. Who may do what
 * is checked by the gateway.
 */
@Injectable()
export class WarmupRunner {
  private readonly logger = new Logger(WarmupRunner.name);
  private readonly advanceTimers = new Map<string, NodeJS.Timeout>();
  private readonly progressTimers = new Map<string, NodeJS.Timeout>();
  private output: WarmupOutput;

  /** Called once by the gateway, which owns the sockets. */
  connect(output: WarmupOutput) {
    this.output = output;
  }

  /** Picks up a draw or a round that was on when the server stopped. */
  resume(room: RetroRoom) {
    this.scheduleAdvance(room);
  }

  /** The room is closed: nothing more may be saved or sent. */
  stop(room: RetroRoom) {
    for (const timers of [this.advanceTimers, this.progressTimers]) {
      clearTimeout(timers.get(room.id));
      timers.delete(room.id);
    }
  }

  async startDraw(room: RetroRoom) {
    if (!room.warmup.startDraw()) return;
    this.scheduleAdvance(room);
    await this.output.syncRoom(room);
  }

  async toggleSkip(room: RetroRoom, userId: string, gameId: WarmupGameId) {
    if (!room.warmup.toggleSkip(userId, gameId)) return;
    await this.output.syncRoom(room);
  }

  /** Everyone who is in the room now plays. */
  async startGame(room: RetroRoom) {
    const userIds = Array.from(
      room.connectedUsers.values(),
      ({ userId }) => userId,
    );
    if (!room.warmup.startGame(userIds)) return;
    this.scheduleAdvance(room);
    await this.output.syncRoom(room);
  }

  async recordProgress(
    room: RetroRoom,
    userId: string,
    progress: WarmupProgressCommand,
  ) {
    if (!room.warmup.recordProgress(userId, progress)) return;
    this.scheduleProgress(room);
    if (progress.state !== "playing") await this.advance(room);
  }

  private async advance(room: RetroRoom) {
    const hasChanged = room.warmup.advance();
    this.scheduleAdvance(room);
    if (hasChanged) await this.output.syncRoom(room);
  }

  private scheduleAdvance(room: RetroRoom) {
    clearTimeout(this.advanceTimers.get(room.id));
    this.advanceTimers.delete(room.id);

    const delay = room.warmup?.getAdvanceDelay() ?? null;
    if (delay === null) return;
    this.advanceTimers.set(
      room.id,
      setTimeout(async () => {
        try {
          await this.advance(room);
        } catch (error) {
          this.logger.error("Could not save the warmup", error);
        }
      }, delay),
    );
  }

  private scheduleProgress(room: RetroRoom) {
    if (this.progressTimers.has(room.id)) return;

    this.progressTimers.set(
      room.id,
      setTimeout(() => {
        this.progressTimers.delete(room.id);
        const { isPlaying, progress } = room.warmup;
        if (isPlaying && progress) this.output.sendProgress(room, progress);
      }, PROGRESS_INTERVAL_MS),
    );
  }
}
