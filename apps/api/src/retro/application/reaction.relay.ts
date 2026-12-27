import { Injectable } from "@nestjs/common";
import {
  createReactionLimiter,
  createTeamReactionDetector,
  type Reaction,
} from "shared/model/retro/reactions";
import type { ReactionsEvent } from "shared/model/retro/retro.events";
import type { User } from "shared/model/retro/retroRoom.interface";
import type { RetroRoom } from "../domain/model/retroRoom.object";

/** Reactions of the whole team go out together, this often. */
export const REACTIONS_INTERVAL_MS = 120;

const LIMITER_SLACK = 2;

export type SendReactions = (room: RetroRoom, event: ReactionsEvent) => void;

/**
 * Passes reactions on to the room. Nothing is saved. They wait a moment for one
 * another, because every message to a room checks the session of each recipient
 * in the database and a clapping team would send dozens of them per second.
 */
@Injectable()
export class ReactionRelay {
  private readonly waiting = new Map<string, ReactionsEvent>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  /** One per person: all tabs of one person share their `User`. */
  private readonly limiters = new WeakMap<
    User,
    ReturnType<typeof createReactionLimiter>
  >();
  private readonly detectors = new WeakMap<
    RetroRoom,
    ReturnType<typeof createTeamReactionDetector>
  >();
  private send: SendReactions;

  /** Called once by the gateway, which owns the sockets. */
  connect(send: SendReactions) {
    this.send = send;
  }

  add(room: RetroRoom, user: User, reaction: Reaction) {
    if (!this.isAllowed(user, reaction)) return;

    const waiting = this.waiting.get(room.id) ?? {
      reactions: [],
      teamReactions: [],
    };
    this.waiting.set(room.id, waiting);
    waiting.reactions.push({ userId: user.userId, reaction });
    const teamReaction = this.detect(room, user, reaction);
    if (teamReaction) waiting.teamReactions.push(teamReaction);
    if (this.timers.has(room.id)) return;

    this.timers.set(
      room.id,
      setTimeout(() => {
        this.stop(room);
        this.send(room, waiting);
      }, REACTIONS_INTERVAL_MS),
    );
  }

  /** The room is closed: nothing more may be sent. */
  stop(room: RetroRoom) {
    clearTimeout(this.timers.get(room.id));
    this.timers.delete(room.id);
    this.waiting.delete(room.id);
  }

  /** Here and not in the browsers, so that everyone gets the same show. */
  private detect(room: RetroRoom, { userId }: User, { type }: Reaction) {
    const detect = this.detectors.get(room) ?? createTeamReactionDetector();
    this.detectors.set(room, detect);
    return detect(userId, type, room.getUsers().length, Date.now());
  }

  private isAllowed(user: User, { type }: Reaction): boolean {
    const isAllowed =
      this.limiters.get(user) ?? createReactionLimiter(LIMITER_SLACK);
    this.limiters.set(user, isAllowed);
    return isAllowed(type, Date.now());
  }
}
