import {
  findTaskIndex,
  insertTasks,
  MAX_TASK_ORDER,
  MIN_TASK_ORDER_GAP,
  TASK_ORDER_STEP,
  type TaskOrder,
} from "shared/model/task/task.order";

const column = (...orders: number[]): TaskOrder[] =>
  orders.map((order, i) => ({ id: `task-${i}`, order }));

/** The column after the orders are saved, as the board shows it. */
const save = (tasks: TaskOrder[], orders: TaskOrder[]): TaskOrder[] => {
  const saved = new Map([...tasks, ...orders].map((task) => [task.id, task]));
  return [...saved.values()].sort((a, b) => a.order - b.order);
};
const ids = (tasks: TaskOrder[]) => tasks.map(({ id }) => id);

describe("insertTasks", () => {
  it.each([
    ["into an empty column", [], 0, TASK_ORDER_STEP],
    ["at the end", [100, 200], 2, 200 + TASK_ORDER_STEP],
    ["at the top, at half of the first one", [100, 200], 0, 50],
    ["between two others", [100, 200], 1, 150],
  ])("gives a number to one task %s", (_name, orders, index, expected) => {
    expect(insertTasks(column(...orders), ["new"], index)).toEqual([
      { id: "new", order: expected },
    ]);
  });

  it("spreads several tasks evenly", () => {
    expect(insertTasks(column(100, 400), ["a", "b"], 1)).toEqual([
      { id: "a", order: 200 },
      { id: "b", order: 300 },
    ]);
  });

  it.each([
    ["there is no room between two tasks", [100, 100.001], 1],
    ["two tasks have the same number", [100, 100], 1],
    ["the previous version of the app left zeros", [0, 0], 0],
    ["the last number is too big", [100, MAX_TASK_ORDER], 2],
  ])("spreads the column out when %s", (_name, orders, index) => {
    const tasks = column(...orders);
    const wanted = ids(tasks).toSpliced(index, 0, "new");

    const saved = save(tasks, insertTasks(tasks, ["new"], index));

    expect(ids(saved)).toEqual(wanted);
    expect(saved.map(({ order }) => order)).toEqual(
      [1, 2, 3].map((i) => i * TASK_ORDER_STEP),
    );
  });

  it("does not save a task that keeps its number", () => {
    const tasks = column(TASK_ORDER_STEP, MAX_TASK_ORDER);

    expect(ids(insertTasks(tasks, ["new"]))).toEqual(["task-1", "new"]);
  });

  it.each([
    ["the same gap", () => 1],
    ["the top", () => 0],
    ["the end", (length: number) => length],
    ["random places", (length: number, i: number) => (i * 7919) % (length + 1)],
  ])("keeps the order after thousands of moves to %s", (_name, getIndex) => {
    let tasks = column(1, 2, 3, 4, 5).map((task, i) => ({
      ...task,
      order: (i + 1) * TASK_ORDER_STEP,
    }));
    let spreads = 0;

    for (let i = 0; i < 5000; i++) {
      const moved = tasks[(i * 31) % tasks.length];
      const others = tasks.filter((task) => task !== moved);
      const index = getIndex(others.length, i);
      const orders = insertTasks(others, [moved.id], index);
      if (orders.length > 1) spreads++;

      tasks = save(others, orders);
      expect(ids(tasks)).toEqual(ids(others).toSpliced(index, 0, moved.id));
      for (const [j, { order }] of tasks.entries()) {
        const gap = order - (tasks[j - 1]?.order ?? 0);
        expect(gap).toBeGreaterThanOrEqual(MIN_TASK_ORDER_GAP / 2);
      }
    }

    // Even the worst moves leave the other tasks alone most of the time.
    expect(spreads).toBeLessThan(5000 / 10);
  });
});

describe("findTaskIndex", () => {
  const tasks = column(1, 2, 3);

  it.each([
    ["between the neighbours", "task-0", "task-1", 1],
    ["at the top", null, "task-0", 0],
    ["at the end", "task-2", null, 3],
    [
      "under the upper one when something got in between",
      "task-0",
      "task-2",
      1,
    ],
    ["above the lower one when the upper one is gone", "deleted", "task-1", 1],
    ["at the end when both are gone", "deleted", "moved", 3],
  ])("puts a task %s", (_name, previousTaskId, nextTaskId, index) => {
    expect(findTaskIndex(tasks, { previousTaskId, nextTaskId })).toBe(index);
  });
});
