import type { TaskMoveCommand } from "shared/model/board/board.commands";
import type { TaskMovedEvent } from "shared/model/board/board.events";
import {
  findTaskIndex,
  insertTasks,
  type TaskOrder,
} from "shared/model/task/task.order";
import type { TaskResponse } from "shared/model/task/task.response";

export const applyOrders = (
  tasks: TaskResponse[],
  orders: TaskOrder[],
): TaskResponse[] => {
  const saved = new Map(orders.map(({ id, order }) => [id, order]));
  return tasks.map((task) => {
    const order = saved.get(task.id);
    return order === undefined ? task : { ...task, order };
  });
};

const sortTasks = (tasks: TaskResponse[]) =>
  tasks.toSorted((a, b) => a.order - b.order);

/** What the API will do with the move, as far as this browser knows. */
const applyMove = (
  tasks: TaskResponse[],
  { taskId, columnId, ...place }: TaskMoveCommand,
): TaskResponse[] => {
  const column = sortTasks(tasks).filter(
    (task) => task.columnId === columnId && task.id !== taskId,
  );
  const orders = insertTasks(column, [taskId], findTaskIndex(column, place));
  return applyOrders(tasks, orders).map((task) =>
    task.id === taskId ? { ...task, columnId } : task,
  );
};

/**
 * The tasks to show, in order: what the API has confirmed, with the user's own
 * moves that are still on their way. Counting them anew after every event keeps
 * a card where it was dropped, also when the events of others come in between.
 */
export const getShownTasks = (
  confirmed: TaskResponse[],
  pendingMoves: TaskMoveCommand[],
): TaskResponse[] => sortTasks(pendingMoves.reduce(applyMove, confirmed));

/** All in one step, so a column that was spread out never shows halfway. */
export const applyMovedEvent = (
  tasks: TaskResponse[],
  { taskId, columnId, updatedAt, orders }: TaskMovedEvent,
): TaskResponse[] =>
  applyOrders(tasks, orders).map((task) =>
    task.id === taskId ? { ...task, columnId, updatedAt } : task,
  );
