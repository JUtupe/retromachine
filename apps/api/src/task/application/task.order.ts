import type { Prisma } from "generated/prisma/client";

/**
 * Oldest first, the order in which the board adds new tasks. Without it
 * PostgreSQL may move a task to another place each time it is edited.
 */
export const TASK_ORDER = [
  { created_at: "asc" },
  { id: "asc" },
] satisfies Prisma.TaskOrderByWithRelationInput[];
