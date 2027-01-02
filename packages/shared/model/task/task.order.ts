/**
 * The order of tasks in a column of the board. A task dropped between two
 * others gets the number halfway between theirs, so a move usually saves one
 * task. The API decides; the web app counts the same way to show the move at
 * once.
 */

/** Between tasks that were added one after another. */
export const TASK_ORDER_STEP = 65_536;
/** Neighbours do not get closer, long before a double runs out of digits. */
export const MIN_TASK_ORDER_GAP = 0.001;
/** Far below 2^53, so that fractions are still exact enough up here. */
export const MAX_TASK_ORDER = 2 ** 40;

export interface TaskOrder {
  id: string;
  order: number;
}

/**
 * Where a task was dropped: the tasks the user saw above and below it, `null`
 * at the edge of the column.
 */
export interface TaskPlace {
  previousTaskId: string | null;
  nextTaskId: string | null;
}

/**
 * The index for a task dropped at `place`. Somebody else may have moved or
 * deleted one of the neighbours in the meantime, and then the other one counts.
 * `column` must not contain the moved task.
 */
export const findTaskIndex = (
  column: TaskOrder[],
  { previousTaskId, nextTaskId }: TaskPlace,
): number => {
  const previous = column.findIndex(({ id }) => id === previousTaskId);
  if (previous !== -1) return previous + 1;
  const next = column.findIndex(({ id }) => id === nextTaskId);
  return next !== -1 ? next : column.length;
};

/**
 * Every order to save when `ids` go to `index` of a sorted `column`. Only
 * theirs as long as there is room. Otherwise the whole column is spread out
 * again, which changes the numbers but never the order of its tasks.
 */
export const insertTasks = (
  column: TaskOrder[],
  ids: string[],
  index = column.length,
): TaskOrder[] => {
  const previous = column[index - 1]?.order ?? 0;
  const next = column[index]?.order;
  const gap =
    next === undefined ? TASK_ORDER_STEP : (next - previous) / (ids.length + 1);

  if (
    gap >= MIN_TASK_ORDER_GAP &&
    previous + gap * ids.length <= MAX_TASK_ORDER
  ) {
    return ids.map((id, i) => ({ id, order: previous + gap * (i + 1) }));
  }

  const saved = new Map(column.map(({ id, order }) => [id, order]));
  const sorted = column.map(({ id }) => id);
  return [...sorted.slice(0, index), ...ids, ...sorted.slice(index)]
    .map((id, i) => ({ id, order: TASK_ORDER_STEP * (i + 1) }))
    .filter(({ id, order }) => saved.get(id) !== order);
};
