import type { SocketErrorEvent } from "../socket";
import type { TaskOrder } from "../task/task.order";
import type { UserRole } from "../user/user.role";

export interface ActiveBoardUser {
  userId: string;
  avatar_link: string;
  role: UserRole;
}

export interface BoardSyncEvent {
  users: ActiveBoardUser[];
}

export interface TaskUpdatedEvent {
  taskId: string;
  columnId: string | null;
  order: number;
  ownerId: string | null;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskCreatedEvent extends TaskUpdatedEvent {
  /** Like in `TaskMovedEvent`. */
  orders: TaskOrder[];
}

export interface TaskMovedEvent {
  moveId: string;
  taskId: string;
  /** Who moved it. */
  userId: string;
  columnId: string;
  updatedAt: Date;
  /** The moved task, and the others when the column had to be spread out. */
  orders: TaskOrder[];
}

export interface TaskDeletedEvent {
  taskId: string;
}

/** Every event the `board` socket sends, with its payload. */
export interface BoardEvents {
  error: SocketErrorEvent;
  event_board_sync: BoardSyncEvent;
  task_created_event: TaskCreatedEvent;
  task_updated_event: TaskUpdatedEvent;
  task_moved_event: TaskMovedEvent;
  task_deleted_event: TaskDeletedEvent;
}
