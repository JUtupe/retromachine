export interface TaskCreateCommand {
  taskId: string;
  columnId: string;
  ownerId: string | null;
  text: string;
}

export interface TaskUpdateCommand {
  taskId: string;
  columnId?: string;
  ownerId?: string | null;
  text?: string;
}

export interface TaskDeleteCommand {
  taskId: string;
}

/** Every command of the `board` socket with its payload. */
export interface BoardCommands {
  command_create_task: TaskCreateCommand;
  command_update_task: TaskUpdateCommand;
  command_delete_task: TaskDeleteCommand;
}
