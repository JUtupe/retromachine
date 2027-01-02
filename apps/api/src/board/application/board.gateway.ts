import { Injectable, UseGuards } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Task } from "generated/prisma/client";
import type {
  BoardCommands,
  TaskCreateCommand,
  TaskDeleteCommand,
  TaskMoveCommand,
  TaskUpdateCommand,
} from "shared/model/board/board.commands";
import type {
  BoardEvents,
  BoardSyncEvent,
  TaskUpdatedEvent,
} from "shared/model/board/board.events";
import type { MessageHandlers } from "shared/model/socket";
import type { UserRole } from "shared/model/user/user.role";
import { Server, Socket } from "socket.io";
import { PrismaService } from "../../prisma/prisma.service";
import { createCommandDecorator } from "../../security/socket-command";
import {
  authenticateSocket,
  findTeamMember,
  getHandshakeId,
  refuseConnection,
} from "../../security/socket-handshake";
import { TeamSocketGuard } from "../../security/team-socket.guard";
import { TeamSocketAccessService } from "../../security/team-socket-access.service";
import { webCors } from "../../security/web-cors";
import {
  canOwnTask,
  rejectTaskCommand,
} from "../../task/application/task-command";
import { addTask, moveTask } from "../../task/application/task-place";

const BoardCommand = createCommandDecorator<BoardCommands>();

const toTaskEvent = (task: Task): TaskUpdatedEvent => ({
  taskId: task.id,
  columnId: task.column_id,
  order: task.order,
  ownerId: task.owner_id,
  text: task.description,
  createdAt: task.created_at,
  updatedAt: task.updated_at,
});

@Injectable()
@UseGuards(TeamSocketGuard)
@WebSocketGateway(3001, { cors: webCors, namespace: "board" })
export class BoardGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server<MessageHandlers<BoardCommands>, MessageHandlers<BoardEvents>>;

  private users = new Map<
    string,
    {
      teamId: string;
      user: {
        id: string;
        avatar_link: string;
        role: UserRole;
      };
    }
  >();

  constructor(
    private prismaService: PrismaService,
    private jwtService: JwtService,
    private accessService: TeamSocketAccessService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const teamId = getHandshakeId(client, "team_id");
      const { id: userId } = authenticateSocket(client, this.jwtService);
      const { user, role } = await findTeamMember(
        this.prismaService,
        teamId,
        userId,
      );

      this.users.set(client.id, {
        user: { id: user.id, avatar_link: user.avatar_link, role },
        teamId,
      });
      this.accessService.register(client, teamId, user.id, (role) => {
        const entry = this.users.get(client.id);
        if (entry) entry.user.role = role;
      });
      await this.accessService.authorize(client);

      client.join(teamId);
      this.emitBoardSync(teamId);
    } catch (reason) {
      this.handleDisconnect(client);
      refuseConnection(client, reason);
    }
  }

  @BoardCommand("command_create_task")
  async handleCreateTask(client: Socket, payload: TaskCreateCommand) {
    const context = this.getTaskCommandContext(client, [
      payload?.taskId,
      payload?.columnId,
    ]);
    if (
      !context ||
      !(await canOwnTask(
        this.prismaService,
        context.teamId,
        payload?.ownerId,
      )) ||
      !(await this.columnBelongsToTeam(context.teamId, payload?.columnId))
    ) {
      rejectTaskCommand(client);
      return;
    }
    let created: Awaited<ReturnType<typeof addTask>>;
    try {
      created = await addTask(this.prismaService, {
        id: payload.taskId,
        column_id: payload.columnId,
        owner_id: payload.ownerId,
        team_id: context.teamId,
        description: payload.text,
      });
    } catch {
      // A duplicate client supplied ID is reported without exposing database details.
      rejectTaskCommand(client);
      return;
    }

    this.server.to(context.teamId).emit("task_created_event", {
      ...toTaskEvent(created.task),
      orders: created.orders,
    });
  }

  @BoardCommand("command_update_task")
  async handleUpdateTask(client: Socket, payload: TaskUpdateCommand) {
    const context = this.getTaskCommandContext(client, [payload?.taskId]);
    if (
      !context ||
      (payload?.ownerId !== undefined &&
        !(await canOwnTask(
          this.prismaService,
          context.teamId,
          payload.ownerId,
        )))
    ) {
      rejectTaskCommand(client);
      return;
    }
    let task: Task;
    try {
      task = await this.prismaService.task.update({
        data: {
          owner_id: payload.ownerId,
          description: payload.text,
        },
        where: { id: payload.taskId, team_id: context.teamId },
      });
    } catch {
      rejectTaskCommand(client);
      return;
    }

    this.server
      .to(context.teamId)
      .emit("task_updated_event", toTaskEvent(task));
  }

  @BoardCommand("command_move_task")
  async handleMoveTask(client: Socket, payload: TaskMoveCommand) {
    const context = this.getTaskCommandContext(client, [
      payload?.moveId,
      payload?.taskId,
      payload?.columnId,
    ]);
    if (
      !context ||
      !(await this.columnBelongsToTeam(context.teamId, payload.columnId))
    ) {
      rejectTaskCommand(client);
      return;
    }
    let moved: Awaited<ReturnType<typeof moveTask>>;
    try {
      moved = await moveTask(this.prismaService, context.teamId, payload);
    } catch {
      rejectTaskCommand(client);
      return;
    }

    this.server.to(context.teamId).emit("task_moved_event", {
      moveId: payload.moveId,
      taskId: moved.task.id,
      userId: context.user.id,
      columnId: payload.columnId,
      updatedAt: moved.task.updated_at,
      orders: moved.orders,
    });
  }

  @BoardCommand("command_delete_task")
  async handleDeleteTask(client: Socket, payload: TaskDeleteCommand) {
    const context = this.getTaskCommandContext(client, [payload?.taskId]);
    if (!context) {
      rejectTaskCommand(client);
      return;
    }
    let task: Task;
    try {
      task = await this.prismaService.task.delete({
        where: { id: payload.taskId, team_id: context.teamId },
      });
    } catch {
      rejectTaskCommand(client);
      return;
    }

    this.server
      .to(context.teamId)
      .emit("task_deleted_event", { taskId: task.id });
  }

  handleDisconnect(client: Socket) {
    this.accessService.unregister(client);
    const user = this.users.get(client.id);
    if (!user) {
      return;
    }

    this.users.delete(client.id);
    this.emitBoardSync(user.teamId);
  }

  private emitBoardSync(teamId: string) {
    const activeUsersMap = new Map(
      Array.from(this.users.values())
        .filter((entry) => entry.teamId === teamId)
        .map((entry) => [
          entry.user.id,
          {
            userId: entry.user.id,
            avatar_link: entry.user.avatar_link,
            role: entry.user.role,
          },
        ]),
    );

    const event: BoardSyncEvent = {
      users: Array.from(activeUsersMap.values()),
    };

    this.server.to(teamId).emit("event_board_sync", event);
  }

  private getTaskCommandContext(client: Socket, ids: unknown[]) {
    const entry = this.users.get(client.id);
    if (
      !entry ||
      ids.some((id) => typeof id !== "string" || id.trim().length === 0)
    )
      return null;
    return entry;
  }

  private async columnBelongsToTeam(teamId: string, columnId: unknown) {
    if (typeof columnId !== "string" || columnId.trim().length === 0)
      return false;
    try {
      return !!(await this.prismaService.boardColumn.findFirst({
        where: { id: columnId, team_id: teamId },
        select: { id: true },
      }));
    } catch {
      return false;
    }
  }
}
