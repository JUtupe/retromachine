import type { Prisma } from "generated/prisma/client";

/**
 * Oldest first, for lists other than the board. Without it PostgreSQL may move
 * a task to another place each time it is edited.
 */
export const TASK_ORDER = [
  { created_at: "asc" },
  { id: "asc" },
] satisfies Prisma.TaskOrderByWithRelationInput[];

/** As the team arranged them in the columns of the board. */
export const BOARD_TASK_ORDER = [
  { order: "asc" },
  ...TASK_ORDER,
] satisfies Prisma.TaskOrderByWithRelationInput[];
