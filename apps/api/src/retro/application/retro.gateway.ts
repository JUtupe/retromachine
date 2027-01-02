import { randomUUID as uuid } from "node:crypto";
import { Injectable, UseFilters, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import * as dayjs from "dayjs";
import { Task, User } from "generated/prisma/client";
import {
  MAX_CARD_TEXT_LENGTH,
  MAX_COLUMN_DESCRIPTION_LENGTH,
  MAX_COLUMN_NAME_LENGTH,
} from "shared/model/limits";
import { ErrorTypes } from "shared/model/retro/ErrorTypes";
import {
  AcceptSuggestionCommand,
  AddCardToCardCommand,
  AddCardToSuggestionCommand,
  AddCardVoteCommand,
  ChangeColumnDescriptionCommand,
  ChangeColumnNameCommand,
  ChangeCurrentDiscussCardCommand,
  ChangeSlotMachineVisibilityCommand,
  ChangeTimerCommand,
  ChangeVoteAmountCommand,
  ClearSuggestionsCommand,
  CreateCardCommand,
  CreateTaskCommand,
  DeleteCardCommand,
  DeleteTaskCommand,
  DrawMachineCommand,
  MoveCardToColumnCommand,
  ReactCommand,
  RejectSuggestionCommand,
  RemoveCardVoteCommand,
  ReorderColumnsCommand,
  RetroCommands,
  StartWarmupDrawCommand,
  StartWarmupGameCommand,
  SuggestGroupsCommand,
  ToggleWarmupSkipCommand,
  UpdateCardCommand,
  UpdateCreatingTaskStateCommand,
  UpdateReadyStateCommand,
  UpdateRoomStateCommand,
  UpdateTaskCommand,
  UpdateWriteStateCommand,
  WarmupProgressCommand,
} from "shared/model/retro/retro.commands";
import {
  RetroEvents,
  RoomSyncEvent,
  SlotMachineDrawnEvent,
} from "shared/model/retro/retro.events";
import { RetroColumn } from "shared/model/retro/retroRoom.interface";
import type { MessageHandlers } from "shared/model/socket";
import type { WarmupState } from "shared/model/warmup/warmup";
import { type Namespace, Socket } from "socket.io";
import { PrismaService } from "../../prisma/prisma.service";
import { createCommandDecorator } from "../../security/socket-command";
import {
  authenticateSocket,
  findTeamMember,
  getHandshakeId,
  HandshakeError,
  refuseConnection,
} from "../../security/socket-handshake";
import { TeamSocketGuard } from "../../security/team-socket.guard";
import { TeamSocketAccessService } from "../../security/team-socket-access.service";
import { webCors } from "../../security/web-cors";
import {
  canOwnTask,
  rejectTaskCommand,
} from "../../task/application/task-command";
import { areCardsSecret, RetroRoom } from "../domain/model/retroRoom.object";
import { RetroRoomPersistence } from "../domain/retro-room.persistence";
import { ReactionRelay } from "./reaction.relay";
import {
  type Access,
  anyone,
  type CommandContext,
  during,
  facilitator,
  reacting,
} from "./retro-access";
import { RetroCommandGuard } from "./retro-command.guard";
import { RetroWsExceptionFilter } from "./retro-ws-exception.filter";
import { canTransition } from "./roomstate.validator";
import { SimilarCardsFinder } from "./similar-cards.finder";
import { WarmupRunner } from "./warmup.runner";

type SocketId = string;

const RetroCommand = createCommandDecorator<RetroCommands>();

const columnEditor = during("reflection", facilitator);

/** The socket room with all connections of one user to one retro. */
const getUserRoomId = (retroId: string, userId: string) =>
  `${retroId}:${userId}`;

@Injectable()
@UseGuards(TeamSocketGuard, RetroCommandGuard)
@UseFilters(RetroWsExceptionFilter)
@WebSocketGateway(3001, { cors: webCors, namespace: "retro" })
export class RetroGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Namespace<
    MessageHandlers<RetroCommands>,
    MessageHandlers<RetroEvents>
  >;

  private users = new Map<
    SocketId,
    { roomId: string; teamId: string; user: User }
  >();
  private retroRooms = new Map<string, RetroRoom>();

  constructor(
    private prismaService: PrismaService,
    private jwtService: JwtService,
    private roomPersistence: RetroRoomPersistence,
    private accessService: TeamSocketAccessService,
    private warmupRunner: WarmupRunner,
    private reactionRelay: ReactionRelay,
    private similarCards: SimilarCardsFinder,
  ) {
    reactionRelay.connect((room, event) =>
      this.server.to(room.id).emit("event_reactions", event),
    );
    warmupRunner.connect({
      syncRoom: (room) => this.emitRoomSync(room),
      sendProgress: (room, progress) =>
        this.server.to(room.id).emit("event_warmup_progress", progress),
    });
  }

  async addRetroRoom(
    retroId: string,
    teamId: string,
    columns: RetroColumn[],
    warmup: WarmupState | null = null,
  ) {
    const retroRoom = new RetroRoom(retroId, teamId, columns, warmup);
    await this.roomPersistence.persist(retroRoom);
    this.retroRooms.set(retroId, retroRoom);
    return retroRoom;
  }

  async restoreRooms() {
    for (const room of await this.roomPersistence.recoverRunningRooms()) {
      this.retroRooms.set(room.id, room);
      this.warmupRunner.resume(room);
    }
  }

  async handleTeamUserAdded(teamId: string, userId: string) {
    for (const room of this.getTeamRooms(teamId)) {
      room.onTeamUserAdded(userId);
      this.server.to(room.id).emit("event_team_users_change");
      await this.emitRoomSync(room);
    }
  }

  async handleTeamUserRemoved(teamId: string, userId: string) {
    for (const room of this.getTeamRooms(teamId)) {
      room.onTeamUserRemoved(userId);
      this.server.to(room.id).emit("event_team_users_change");
      await this.emitRoomSync(room);
    }

    // Disconnect all user sessions from the team
    const userSocketIds: string[] = [];
    for (const [socketId, entry] of Array.from(this.users.entries())) {
      if (entry.teamId === teamId && entry.user.id === userId) {
        userSocketIds.push(socketId);
      }
    }
    for (const socket of await this.server.fetchSockets()) {
      if (userSocketIds.includes(socket.id)) {
        socket.disconnect();
      }
    }
  }

  async handleTeamDeleted(teamId: string) {
    for (const room of this.getTeamRooms(teamId)) await this.closeRoom(room);
  }

  async closeStaleRooms(): Promise<number> {
    let closedRooms = 0;

    for (const [, room] of this.retroRooms) {
      const isStaleRoom =
        room.connectedUsers.size === 0 &&
        dayjs(room.lastDisconnectionDate).add(30, "m").isBefore(dayjs());

      if (isStaleRoom) {
        closedRooms += 1;
        await this.closeRoom(room);
      }
    }

    return closedRooms;
  }

  async closeRoom(room: RetroRoom) {
    await this.roomPersistence.finish(room);

    this.retroRooms.delete(room.id);
    this.warmupRunner.stop(room);
    this.reactionRelay.stop(room);
    this.server.to(room.id).emit("event_close_room");
    await this.accessService.flushBroadcasts(this.server.adapter);
    this.server.to(room.id).disconnectSockets(true);
  }

  async handleConnection(client: Socket) {
    try {
      const retroId = getHandshakeId(client, "retro_id");
      const { id: userId } = authenticateSocket(client, this.jwtService);
      const room = this.retroRooms.get(retroId);
      if (!room) {
        throw new HandshakeError(
          ErrorTypes.RetrospectiveNotFound,
          `Retrospective (${retroId}) not found`,
        );
      }
      const { user, role } = await findTeamMember(
        this.prismaService,
        room.teamId,
        userId,
      );

      room.addUser(client.id, user, role);
      this.users.set(client.id, {
        user,
        teamId: room.teamId,
        roomId: room.id,
      });
      this.accessService.register(client, room.teamId, user.id, (role) => {
        const roomUser = room.connectedUsers.get(client.id);
        if (roomUser) roomUser.role = role;
      });
      await this.accessService.authorize(client);

      client.join([room.id, getUserRoomId(room.id, user.id)]);
      room.addParticipant(user.id);
      await this.emitRoomSync(room);
    } catch (reason) {
      this.handleDisconnect(client);
      refuseConnection(client, reason);
    }
  }

  handleDisconnect(client: Socket) {
    this.accessService.unregister(client);
    const entry = this.users.get(client.id);
    if (!entry) return;

    this.users.delete(client.id);
    const room = this.retroRooms.get(entry.roomId);
    if (!room) return;

    room.removeUser(client.id);
    this.sendRoomSync(room.getRoomSyncData());
  }

  @RetroCommand("command_ready")
  async handleReady(client: Socket, { readyState }: UpdateReadyStateCommand) {
    await this.changeRoom(client, anyone, ({ user }) => {
      if (user.isReady === readyState) return false;
      user.isReady = readyState;
      return true;
    });
  }

  @RetroCommand("command_room_state")
  async handleRoomState(client: Socket, { roomState }: UpdateRoomStateCommand) {
    await this.changeRoom(client, facilitator, ({ room }) => {
      if (!canTransition(room, roomState)) return false;
      room.changeState(roomState);
      if (roomState === "group") this.similarCards.prepare();
      return true;
    });
  }

  @RetroCommand("command_timer_change")
  async handleChangeTimer(client: Socket, { timestamp }: ChangeTimerCommand) {
    await this.run(client, facilitator, async ({ room }) => {
      if (room.timerEnds === timestamp) return;
      room.timerEnds = timestamp;

      await this.roomPersistence.persist(room);
      this.server
        .to(room.id)
        .emit("event_timer_change", { timerEnds: timestamp });
    });
  }

  @RetroCommand("command_close_room")
  async handleCloseRoom(client: Socket) {
    await this.run(client, facilitator, ({ room }) => this.closeRoom(room));
  }

  // warmup

  @RetroCommand("command_start_warmup_draw")
  async handleStartWarmupDraw(client: Socket, _: StartWarmupDrawCommand) {
    await this.run(client, during("warmup", facilitator), ({ room }) =>
      this.warmupRunner.startDraw(room),
    );
  }

  @RetroCommand("command_start_warmup_game")
  async handleStartWarmupGame(client: Socket, _: StartWarmupGameCommand) {
    await this.run(client, during("warmup", facilitator), ({ room }) =>
      this.warmupRunner.startGame(room),
    );
  }

  @RetroCommand("command_toggle_warmup_skip")
  async handleToggleWarmupSkip(
    client: Socket,
    { gameId }: ToggleWarmupSkipCommand,
  ) {
    await this.run(client, during("warmup", anyone), ({ room, user }) =>
      this.warmupRunner.toggleSkip(room, user.userId, gameId),
    );
  }

  @RetroCommand("command_warmup_progress")
  async handleWarmupProgress(client: Socket, progress: WarmupProgressCommand) {
    await this.run(client, during("warmup", anyone), ({ room, user }) =>
      this.warmupRunner.recordProgress(room, user.userId, progress),
    );
  }

  // reflection

  @RetroCommand("command_create_card")
  async handleNewCard(client: Socket, { text, columnId }: CreateCardCommand) {
    await this.changeRoom(client, anyone, ({ room, user }) => {
      if (text.trim().length === 0 || !room.hasColumn(columnId)) return false;
      room.cards.unshift({
        id: uuid(),
        text: text.slice(0, MAX_CARD_TEXT_LENGTH),
        columnId,
        authorId: user.userId,
        parentCardId: null,
      });
      return true;
    });
  }

  @RetroCommand("command_update_card")
  async handleUpdateCard(client: Socket, { cardId, text }: UpdateCardCommand) {
    await this.changeRoom(client, anyone, ({ room, user }) => {
      const card = room.cards.find(
        ({ id, authorId }) => id === cardId && authorId === user.userId,
      );
      if (!card || text.trim().length === 0) return false;
      card.text = text.slice(0, MAX_CARD_TEXT_LENGTH);
      return true;
    });
  }

  @RetroCommand("command_delete_card")
  async handleDeleteCard(client: Socket, { cardId }: DeleteCardCommand) {
    await this.changeRoom(client, anyone, ({ room, user }) =>
      room.deleteCard(cardId, user.userId),
    );
  }

  @RetroCommand("command_write_state")
  async handleWriteState(
    client: Socket,
    { columnId, writeState }: UpdateWriteStateCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room, user }) => {
      if (!room.hasColumn(columnId)) return false;
      if (writeState) user.writingInColumns.add(columnId);
      else user.writingInColumns.delete(columnId);
      return true;
    });
  }

  @RetroCommand("command_change_column_name")
  async handleChangeColumnName(
    client: Socket,
    { columnId, name: requestedName }: ChangeColumnNameCommand,
  ) {
    await this.run(client, columnEditor, async ({ room }) => {
      const name = requestedName.trim().slice(0, MAX_COLUMN_NAME_LENGTH);
      if (name.length === 0 || !room.changeColumnName(columnId, name)) return;

      await this.roomPersistence.persist(room);
      this.server
        .to(room.id)
        .emit("event_column_name_changed", { columnId, name });
    });
  }

  @RetroCommand("command_change_column_description")
  async handleChangeColumnDescription(
    client: Socket,
    { columnId, description: requested }: ChangeColumnDescriptionCommand,
  ) {
    await this.run(client, columnEditor, async ({ room }) => {
      const description = requested
        .trim()
        .slice(0, MAX_COLUMN_DESCRIPTION_LENGTH);
      if (!room.changeColumnDescription(columnId, description)) return;

      await this.roomPersistence.persist(room);
      this.server
        .to(room.id)
        .emit("event_column_description_changed", { columnId, description });
    });
  }

  @RetroCommand("command_reorder_columns")
  async handleReorderColumns(
    client: Socket,
    { fromColumnId, toColumnId }: ReorderColumnsCommand,
  ) {
    await this.run(client, columnEditor, async ({ room }) => {
      if (!room.reorderColumns(fromColumnId, toColumnId)) return;
      const columnIds = room.retroColumns.map((column) => column.id);

      await this.roomPersistence.persist(room);
      this.server.to(room.id).emit("event_columns_reordered", { columnIds });
    });
  }

  // group

  @RetroCommand("command_card_add_to_card")
  async handleCardAddToCard(
    client: Socket,
    { parentCardId, cardId }: AddCardToCardCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.addCardToCard(parentCardId, cardId),
    );
  }

  @RetroCommand("command_move_card_to_column")
  async handleMoveCardToColumn(
    client: Socket,
    { cardId, columnId }: MoveCardToColumnCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.moveCardToColumn(cardId, columnId),
    );
  }

  @RetroCommand("command_change_slot_machine_visibility")
  async handleChangeSlotMachineVisibility(
    client: Socket,
    { isVisible }: ChangeSlotMachineVisibilityCommand,
  ) {
    await this.changeRoom(client, facilitator, ({ room }) => {
      room.setSlotMachineVisibility(isVisible);
      return true;
    });
  }

  @RetroCommand("command_draw_slot_machine")
  async handleDrawSlotMachine(client: Socket, _: DrawMachineCommand) {
    await this.run(client, anyone, async ({ room, user }) => {
      room.drawMachine();
      const event: SlotMachineDrawnEvent = {
        highlightedUserId: room.highlightedUserId,
        actorId: user.userId,
      };

      await this.roomPersistence.persist(room);
      this.server.to(room.id).emit("event_slot_machine_drawn", event);
    });
  }

  @RetroCommand("command_suggest_groups")
  async handleSuggestGroups(client: Socket, _: SuggestGroupsCommand) {
    await this.run(client, during("group", facilitator), async ({ room }) => {
      if (room.isSuggesting) return;
      room.isSuggesting = true;
      try {
        await this.emitRoomSync(room);
        const groups = await this.similarCards.find(room.getFreeCards());
        if (room.roomState === "group") room.suggestGroups(groups);
      } finally {
        room.isSuggesting = false;
      }

      // The search takes a moment, and the retro could end in the meantime.
      if (!this.retroRooms.has(room.id)) return;
      await this.emitRoomSync(room);
      if (room.suggestions.length === 0) client.emit("event_no_suggestions");
    });
  }

  @RetroCommand("command_clear_suggestions")
  async handleClearSuggestions(client: Socket, _: ClearSuggestionsCommand) {
    await this.changeRoom(client, facilitator, ({ room }) =>
      room.clearSuggestions(),
    );
  }

  @RetroCommand("command_accept_suggestion")
  async handleAcceptSuggestion(
    client: Socket,
    { suggestionId }: AcceptSuggestionCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.acceptSuggestion(suggestionId),
    );
  }

  @RetroCommand("command_reject_suggestion")
  async handleRejectSuggestion(
    client: Socket,
    { suggestionId }: RejectSuggestionCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.rejectSuggestion(suggestionId),
    );
  }

  @RetroCommand("command_add_card_to_suggestion")
  async handleAddCardToSuggestion(
    client: Socket,
    { suggestionId, cardId }: AddCardToSuggestionCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.addCardToSuggestion(suggestionId, cardId),
    );
  }

  // vote

  @RetroCommand("command_vote_on_card")
  async handleVoteOnCard(client: Socket, { parentCardId }: AddCardVoteCommand) {
    await this.changeRoom(client, during("vote", anyone), ({ room, user }) =>
      room.addVote(user.userId, parentCardId),
    );
  }

  @RetroCommand("command_remove_vote_on_card")
  async handleRemoveVoteOnCard(
    client: Socket,
    { parentCardId }: RemoveCardVoteCommand,
  ) {
    await this.changeRoom(client, during("vote", anyone), ({ room, user }) =>
      room.removeVote(user.userId, parentCardId),
    );
  }

  @RetroCommand("command_change_vote_amount")
  async handleChangeVoteAmount(
    client: Socket,
    { votesAmount }: ChangeVoteAmountCommand,
  ) {
    await this.changeRoom(client, facilitator, ({ room }) => {
      room.setVoteAmount(votesAmount);
      return true;
    });
  }

  // discuss

  @RetroCommand("command_change_discussion_card")
  async handleChangeDiscussionCard(
    client: Socket,
    { cardId }: ChangeCurrentDiscussCardCommand,
  ) {
    await this.changeRoom(client, anyone, ({ room }) =>
      room.changeDiscussionCard(cardId),
    );
  }

  @RetroCommand("command_creating_task_state")
  async handleCreatingTaskState(
    client: Socket,
    { creatingTaskState }: UpdateCreatingTaskStateCommand,
  ) {
    await this.changeRoom(client, anyone, ({ user }) => {
      if (user.isCreatingTask === creatingTaskState) return false;
      user.isCreatingTask = creatingTaskState;
      return true;
    });
  }

  @RetroCommand("command_create_action_point")
  async handleAddTask(
    client: Socket,
    { description, ownerId }: CreateTaskCommand,
  ) {
    await this.run(client, anyone, async ({ room }) => {
      if (!(await canOwnTask(this.prismaService, room.teamId, ownerId))) {
        rejectTaskCommand(client);
        return;
      }

      const board = await this.prismaService.board.findUnique({
        where: { team_id: room.teamId },
      });
      if (!board) return;
      const task = await this.prismaService.task.create({
        data: {
          description,
          owner_id: ownerId,
          retro_id: room.id,
          team_id: room.teamId,
          column_id: board.default_column_id,
        },
      });

      room.addTask({ ...task, parentCardId: room.discussionCardId });
      await this.emitRoomSync(room);
    });
  }

  @RetroCommand("command_update_action_point")
  async handleUpdateTask(
    client: Socket,
    { taskId, description, ownerId }: UpdateTaskCommand,
  ) {
    await this.run(client, anyone, async ({ room }) => {
      if (!(await canOwnTask(this.prismaService, room.teamId, ownerId))) {
        rejectTaskCommand(client);
        return;
      }

      let task: Task;
      try {
        task = await this.prismaService.task.update({
          data: { description, owner_id: ownerId },
          where: { id: taskId, team_id: room.teamId, retro_id: room.id },
        });
      } catch {
        rejectTaskCommand(client);
        return;
      }

      room.updateTask(task);
      await this.emitRoomSync(room);
    });
  }

  @RetroCommand("command_delete_action_point")
  async handleDeleteTask(client: Socket, { taskId }: DeleteTaskCommand) {
    await this.run(client, anyone, async ({ room }) => {
      try {
        await this.prismaService.task.delete({
          where: { id: taskId, team_id: room.teamId, retro_id: room.id },
        });
      } catch {
        rejectTaskCommand(client);
        return;
      }

      room.deleteTask(taskId);
      await this.emitRoomSync(room);
    });
  }

  // reactions

  @RetroCommand("command_react")
  async handleReact(client: Socket, { reaction }: ReactCommand) {
    await this.run(client, reacting, async ({ room, user }) =>
      this.reactionRelay.add(room, user, reaction),
    );
  }

  /**
   * The one way in for commands: finds the room of the client and runs the
   * command only for those who may use it now. RetroCommandGuard has already
   * checked the payload.
   */
  private async run(
    client: Socket,
    access: Access,
    command: (context: CommandContext) => Promise<void>,
  ) {
    const context = this.getCommandContext(client);
    if (context && access(context)) await command(context);
  }

  /** Runs a command and sends the room to everyone if it returned true. */
  private async changeRoom(
    client: Socket,
    access: Access,
    change: (context: CommandContext) => boolean,
  ) {
    await this.run(client, access, async (context) => {
      if (change(context)) await this.emitRoomSync(context.room);
    });
  }

  /** Null for a client who has left or whose room is already closed. */
  private getCommandContext(client: Socket): CommandContext | null {
    const entry = this.users.get(client.id);
    const room = entry && this.retroRooms.get(entry.roomId);
    const user = room?.connectedUsers.get(client.id);
    return room && user ? { room, user } : null;
  }

  private getTeamRooms(teamId: string): RetroRoom[] {
    return Array.from(this.retroRooms.values()).filter(
      (room) => room.teamId === teamId,
    );
  }

  private async emitRoomSync(room: RetroRoom) {
    // Detach the emitted state from subsequent concurrent commands.
    const snapshot: RoomSyncEvent = JSON.parse(
      JSON.stringify(room.getRoomSyncData()),
    );
    await this.roomPersistence.persist(room);
    this.sendRoomSync(snapshot);
  }

  /** Everyone gets the same state, but while cards are secret only their own. */
  private sendRoomSync(sync: RoomSyncEvent) {
    if (!areCardsSecret(sync.roomState)) {
      this.server.to(sync.id).emit("event_room_sync", sync);
      return;
    }
    for (const { userId } of sync.users) {
      this.server.to(getUserRoomId(sync.id, userId)).emit("event_room_sync", {
        ...sync,
        cards: sync.cards.filter((card) => card.authorId === userId),
      });
    }
  }
}
