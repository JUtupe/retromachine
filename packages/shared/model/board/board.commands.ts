import type { TaskPlace } from "../task/task.order";

export interface TaskCreateCommand {
  taskId: string;
  columnId: string;
  ownerId: string | null;
  text: string;
}

export interface TaskUpdateCommand {
  taskId: string;
  ownerId?: string | null;
  text?: string;
}

/** Moves a task to another column or to another place in the same one. */
export interface TaskMoveCommand extends TaskPlace {
  /** Comes back in the event, so that the sender knows the move is saved. */
  moveId: string;
  taskId: string;
  columnId: string;
}

export interface TaskDeleteCommand {
  taskId: string;
}

/** Every command of the `board` socket with its payload. */
export interface BoardCommands {
  command_create_task: TaskCreateCommand;
  command_update_task: TaskUpdateCommand;
  command_move_task: TaskMoveCommand;
  command_delete_task: TaskDeleteCommand;
}
