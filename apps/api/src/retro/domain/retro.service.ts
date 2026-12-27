import { randomUUID as uuid } from "node:crypto";
import { Injectable, type OnModuleInit } from "@nestjs/common";
import { RetroCreateRequest } from "shared/model/retro/retro.request";
import type { WarmupSelection, WarmupState } from "shared/model/warmup/warmup";
import { PrismaService } from "src/prisma/prisma.service";
import { RetroGateway } from "../application/retro.gateway";
import { RetroRoom } from "./model/retroRoom.object";
import { createWarmupState } from "./model/warmup.object";
import { toRoomState } from "./retro-room.persistence";

const toWarmupState = (selection?: WarmupSelection): WarmupState | null => {
  if (!selection || selection.mode === "none") return null;
  return createWarmupState(
    selection.mode === "selected" ? selection.gameId : null,
  );
};

@Injectable()
export class RetroService implements OnModuleInit {
  constructor(
    private prismaService: PrismaService,
    private retroGateway: RetroGateway,
  ) {}

  async onModuleInit() {
    await this.retroGateway.restoreRooms();
  }

  async createRetro(userId: string, request: RetroCreateRequest) {
    const retroId = uuid();
    const columns = request.columns.map((column) => ({
      id: uuid(),
      name: column.name,
      description: column.desc ?? "",
      isWriting: false,
      teamCardsAmount: 0,
    }));
    const warmup = toWarmupState(request.warmup);
    const room = new RetroRoom(retroId, request.teamId, columns, warmup);
    const retro = await this.prismaService.retrospective.create({
      data: {
        id: retroId,
        date: room.createdDate,
        is_running: true,
        team_id: request.teamId,
        room_state: toRoomState(room),
      },
    });

    await this.retroGateway.addRetroRoom(
      retroId,
      request.teamId,
      columns,
      warmup,
    );

    return retro;
  }
}
