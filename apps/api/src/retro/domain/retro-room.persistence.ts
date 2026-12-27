import { Injectable } from "@nestjs/common";
import type { Retrospective } from "generated/prisma/client";
import type {
  RetroArchive,
  RetroPerson,
} from "shared/model/retro/retro.response";
import { PrismaService } from "../../prisma/prisma.service";
import { toJsonb } from "../../prisma/to-jsonb";
import { TASK_ORDER } from "../../task/application/task.order";
import { RetroRoom, type RetroRoomSnapshot } from "./model/retroRoom.object";
import {
  getPeopleIds,
  readSavedRoom,
  toArchiveActionPoints,
  toRetroArchive,
} from "./retro-archive";

/** A detached copy, safe to write after the room has changed again. */
export const toRoomState = (room: RetroRoom) => toJsonb(room.getSnapshot());

@Injectable()
export class RetroRoomPersistence {
  private pendingWrites = new Map<string, Promise<void>>();

  constructor(private prismaService: PrismaService) {}

  async recoverRunningRooms(): Promise<RetroRoom[]> {
    const retros = await this.prismaService.retrospective.findMany({
      where: { is_running: true },
    });
    const rooms: RetroRoom[] = [];

    for (const retro of retros) {
      try {
        if (!retro.room_state)
          throw new Error("Missing retrospective snapshot");
        rooms.push(
          RetroRoom.restore(
            retro.id,
            retro.team_id,
            retro.room_state as unknown as RetroRoomSnapshot,
          ),
        );
      } catch {
        await this.markFinished(retro.id);
      }
    }

    return rooms;
  }

  persist(room: RetroRoom): Promise<void> {
    const room_state = toRoomState(room);
    return this.enqueue(room.id, async () => {
      await this.prismaService.retrospective.update({
        where: { id: room.id },
        data: { room_state },
      });
    });
  }

  /** Ends the retro and leaves its final state, with names, for the archive. */
  async finish(room: RetroRoom): Promise<void> {
    // Set on the room, so a late write cannot save it without the names.
    room.people = await this.findPeople(getPeopleIds(room.getSnapshot()));
    const room_state = toRoomState(room);
    await this.enqueue(room.id, async () => {
      // updateMany: the retro may already be gone (team deletion cascades),
      // which must not turn closing the room into an error.
      await this.prismaService.retrospective.updateMany({
        where: { id: room.id },
        data: { is_running: false, room_state },
      });
    });
  }

  /** What is left of a finished retro; null while it is running. */
  async loadArchive(retro: Retrospective): Promise<RetroArchive | null> {
    if (retro.is_running) return null;

    const room = readSavedRoom(retro.room_state);
    if (!room) {
      const tasks = await this.prismaService.task.findMany({
        where: { retro_id: retro.id },
        orderBy: TASK_ORDER,
      });
      const people = await this.findPeople(
        tasks.flatMap((task) => task.owner_id ?? []),
      );
      return {
        source: "board",
        actionPoints: toArchiveActionPoints(tasks, people),
      };
    }

    // Retros that ended before names were saved fall back to today's names.
    const savedIds = new Set(room.people.map((person) => person.id));
    const people = await this.findPeople(
      getPeopleIds(room).filter((id) => !savedIds.has(id)),
    );
    return toRetroArchive(room, [...room.people, ...people]);
  }

  /** Ends a retro whose room could not be restored; its saved state stays. */
  private async markFinished(roomId: string): Promise<void> {
    await this.prismaService.retrospective.updateMany({
      where: { id: roomId },
      data: { is_running: false },
    });
  }

  /** Writes to one room run in call order; a failed one does not block the next. */
  private enqueue(roomId: string, run: () => Promise<void>): Promise<void> {
    const previous = this.pendingWrites.get(roomId) ?? Promise.resolve();
    const write = previous.catch(() => undefined).then(run);

    this.pendingWrites.set(roomId, write);
    void write
      .finally(() => {
        if (this.pendingWrites.get(roomId) === write) {
          this.pendingWrites.delete(roomId);
        }
      })
      .catch(() => undefined);

    return write;
  }

  private async findPeople(ids: string[]): Promise<RetroPerson[]> {
    if (ids.length === 0) return [];
    return this.prismaService.user.findMany({
      where: { id: { in: ids } },
      // Goes into the archive the whole team can read: no e-mail here.
      select: { id: true, nick: true, avatar_link: true },
    });
  }
}
