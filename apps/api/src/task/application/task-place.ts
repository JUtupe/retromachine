import { randomUUID } from "node:crypto";
import type { Prisma, Task } from "generated/prisma/client";
import type { TaskMoveCommand } from "shared/model/board/board.commands";
import {
  findTaskIndex,
  insertTasks,
  type TaskOrder,
} from "shared/model/task/task.order";
import type { PrismaService } from "../../prisma/prisma.service";
import { BOARD_TASK_ORDER } from "./task.order";

type Transaction = Prisma.TransactionClient;
type NewTask = Omit<Prisma.TaskUncheckedCreateInput, "order" | "column_id"> & {
  column_id: string;
};

/** A task in its new place, with every order that it took. */
interface PlacedTask {
  task: Task;
  orders: TaskOrder[];
}

/**
 * Tasks of a team get their places one transaction at a time. Otherwise two
 * tasks dropped in the same gap at once would get the same order.
 */
const lockBoard = async (tx: Transaction, teamId: string) => {
  await tx.$queryRaw`
    SELECT 1 FROM "Board" WHERE "team_id" = ${teamId} FOR NO KEY UPDATE`;
};

const getColumn = (
  tx: Transaction,
  columnId: string,
  movedTaskId?: string,
): Promise<TaskOrder[]> =>
  tx.task.findMany({
    where: { column_id: columnId, id: { not: movedTaskId } },
    select: { id: true, order: true },
    orderBy: BOARD_TASK_ORDER,
  });

/** Not with Prisma, which would mark all these tasks as just edited. */
const saveOrders = async (tx: Transaction, orders: TaskOrder[]) => {
  if (orders.length === 0) return;
  await tx.$executeRaw`
    UPDATE "Task" SET "order" = "place"."order"
    FROM unnest(
      ${orders.map(({ id }) => id)}::text[],
      ${orders.map(({ order }) => order)}::double precision[]
    ) AS "place"("id", "order")
    WHERE "Task"."id" = "place"."id"`;
};

/** Creates a task at the end of its column. */
export const addTask = (
  prisma: PrismaService,
  { id = randomUUID(), ...data }: NewTask,
): Promise<PlacedTask> =>
  prisma.$transaction(async (tx) => {
    await lockBoard(tx, data.team_id);
    const column = await getColumn(tx, data.column_id);
    const orders = insertTasks(column, [id]);
    const task = await tx.task.create({
      data: {
        ...data,
        id,
        order: orders.find((saved) => saved.id === id)?.order,
      },
    });
    await saveOrders(
      tx,
      orders.filter((saved) => saved.id !== id),
    );
    return { task, orders };
  });

/** Fails when the team has no such task. The column must belong to the team. */
export const moveTask = (
  prisma: PrismaService,
  teamId: string,
  { taskId, columnId, ...place }: TaskMoveCommand,
): Promise<PlacedTask> =>
  prisma.$transaction(async (tx) => {
    await lockBoard(tx, teamId);
    const column = await getColumn(tx, columnId, taskId);
    const orders = insertTasks(column, [taskId], findTaskIndex(column, place));
    const task = await tx.task.update({
      where: { id: taskId, team_id: teamId },
      data: {
        column_id: columnId,
        order: orders.find((saved) => saved.id === taskId)?.order,
      },
    });
    await saveOrders(
      tx,
      orders.filter((saved) => saved.id !== taskId),
    );
    return { task, orders };
  });

/** Empties columns that are about to be deleted, in the order of the board. */
export const moveTasksToEnd = async (
  tx: Transaction,
  teamId: string,
  { from, to }: { from: string[]; to: string },
) => {
  await lockBoard(tx, teamId);
  const moved = await tx.task.findMany({
    where: { column_id: { in: from } },
    select: { id: true },
    orderBy: [{ Column: { order: "asc" } }, ...BOARD_TASK_ORDER],
  });
  const ids = moved.map(({ id }) => id);

  await saveOrders(tx, insertTasks(await getColumn(tx, to), ids));
  await tx.task.updateMany({
    where: { id: { in: ids } },
    data: { column_id: to },
  });
};
