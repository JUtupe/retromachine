import type { SocketErrorEvent } from "../socket";
import type { UserRole } from "../user/user.role";

export interface ActiveBoardUser {
  userId: string;
  avatar_link: string;
  role: UserRole;
}

export interface BoardSyncEvent {
  users: ActiveBoardUser[];
}

export interface TaskCreatedEvent {
  taskId: string;
  columnId: string | null;
  ownerId: string | null;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export type TaskUpdatedEvent = TaskCreatedEvent;

export interface TaskDeletedEvent {
  taskId: string;
}

/** Every event the `board` socket sends, with its payload. */
export interface BoardEvents {
  error: SocketErrorEvent;
  event_board_sync: BoardSyncEvent;
  task_created_event: TaskCreatedEvent;
  task_updated_event: TaskUpdatedEvent;
  task_deleted_event: TaskDeletedEvent;
}
