import type { TaskMoveCommand } from "shared/model/board/board.commands";
import type { TaskResponse } from "shared/model/task/task.response";
import { describe, expect, it } from "vitest";
import { applyMovedEvent, getShownTasks } from "./boardTasks";

const date = new Date("2027-01-02T12:00:00Z");
const task = (id: string, order: number, columnId = "todo"): TaskResponse => ({
  id,
  order,
  columnId,
  ownerId: null,
  text: id,
  createdAt: date,
  updatedAt: date,
});
const move = (
  taskId: string,
  previousTaskId: string | null,
  nextTaskId: string | null,
  columnId = "todo",
): TaskMoveCommand => ({
  moveId: `move-${taskId}`,
  taskId,
  columnId,
  previousTaskId,
  nextTaskId,
});
const event = (taskId: string, orders: [string, number][]) => ({
  moveId: "foreign",
  userId: "somebody",
  taskId,
  columnId: "todo",
  updatedAt: date,
  orders: orders.map(([id, order]) => ({ id, order })),
});
const shown = (
  tasks: TaskResponse[],
  moves: TaskMoveCommand[] = [],
  columnId = "todo",
) =>
  getShownTasks(tasks, moves)
    .filter((task) => task.columnId === columnId)
    .map(({ id }) => id);

const tasks = [task("a", 100), task("b", 200), task("c", 300)];

describe("the tasks shown on the board", () => {
  it("shows a move before the API answers", () => {
    expect(shown(tasks, [move("c", "a", "b")])).toEqual(["a", "c", "b"]);
    const moves = [move("a", null, null, "done")];
    expect(shown(tasks, moves)).toEqual(["b", "c"]);
    expect(shown(tasks, moves, "done")).toEqual(["a"]);
  });

  it("goes back when the API rejects the move", () => {
    shown(tasks, [move("c", "a", "b")]);
    expect(shown(tasks)).toEqual(["a", "b", "c"]);
  });

  it("looks the same before and after the API confirms the move", () => {
    const pending = [move("c", "a", "b")];
    const before = shown(tasks, pending);
    const saved = applyMovedEvent(tasks, event("c", [["c", 150]]));

    // The event and the end of the pending move may come in separate renders.
    expect(shown(saved, pending)).toEqual(before);
    expect(shown(saved)).toEqual(before);
  });

  it("keeps an own move when somebody moves another card first", () => {
    const pending = [move("c", "a", "b")];
    const foreign = applyMovedEvent(tasks, event("b", [["b", 50]]));

    expect(shown(foreign, pending)).toEqual(["b", "a", "c"]);
  });

  it("does not bring back the first of two quick moves of a card", () => {
    const first = move("c", "a", "b");
    const second = move("c", null, "a");
    expect(shown(tasks, [first, second])).toEqual(["c", "a", "b"]);

    const saved = applyMovedEvent(tasks, event("c", [["c", 150]]));
    expect(shown(saved, [second])).toEqual(["c", "a", "b"]);
  });

  it("does not move anything when the column is spread out", () => {
    const crowded = [task("a", 1), task("b", 1.001), task("c", 1.002)];
    const spread = event("c", [
      ["c", 131_072],
      ["a", 65_536],
      ["b", 196_608],
    ]);

    expect(shown(crowded, [move("c", "a", "b")])).toEqual(["a", "c", "b"]);
    expect(shown(applyMovedEvent(crowded, spread))).toEqual(["a", "c", "b"]);
  });

  it("ignores a move of a task that somebody has just deleted", () => {
    expect(shown(tasks.slice(0, 2), [move("c", "a", "b")])).toEqual(["a", "b"]);
  });
});
