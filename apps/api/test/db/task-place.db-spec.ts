import { randomUUID } from "node:crypto";
import { MAX_TASK_ORDER, TASK_ORDER_STEP } from "shared/model/task/task.order";
import { AuthAbilityFactory } from "../../src/auth/auth.ability";
import type { JWTUser } from "../../src/auth/jwt/JWTUser";
import { BoardController } from "../../src/board/application/board.controller";
import { BoardService } from "../../src/board/board.service";
import type { PrismaService } from "../../src/prisma/prisma.service";
import { addTask, moveTask } from "../../src/task/application/task-place";
import { TeamService } from "../../src/team/team.service";
import { cleanUp, connect, createUser } from "./database";

const LONG_AGO = new Date("2026-01-01T12:00:00Z");

describe("places of tasks in PostgreSQL", () => {
  let prisma: PrismaService;
  let boards: BoardController;
  let owner: JWTUser;
  let teamId: string;
  let columns: string[];
  const teamIds: string[] = [];
  const userIds: string[] = [];

  beforeAll(async () => {
    prisma = await connect();
    boards = new BoardController(
      new BoardService(prisma),
      prisma,
      new AuthAbilityFactory(),
    );
  });
  beforeEach(async () => {
    const user = await createUser(prisma, "owner");
    userIds.push(user.id);
    const team = await new TeamService(
      prisma,
      {} as never,
      {} as never,
    ).createTeam(user as unknown as JWTUser, { name: "Place test" });
    teamIds.push(team.id);
    teamId = team.id;
    owner = {
      ...user,
      teams: [{ id: teamId, role: "OWNER" }],
    } as unknown as JWTUser;
    columns = (await boards.getBoard(owner, teamId)).columns.map(
      ({ id }) => id,
    );
  });
  afterAll(() => cleanUp(prisma, { teamIds, userIds }));

  /** The text is the name of the task, unique only in one test. */
  const add = async (text: string, columnId = columns[0]) => {
    const { task } = await addTask(prisma, {
      description: text,
      team_id: teamId,
      column_id: columnId,
    });
    return task.id;
  };
  /** Gives the tasks their orders and a date of the last edit. */
  const setOrders = async (orders: Record<string, number>) => {
    for (const [id, order] of Object.entries(orders)) {
      await prisma.task.update({
        where: { id },
        data: { order, updated_at: LONG_AGO },
      });
    }
  };
  const move = (
    taskId: string,
    previousTaskId: string | null,
    nextTaskId: string | null,
    columnId = columns[0],
  ) =>
    moveTask(prisma, teamId, {
      moveId: randomUUID(),
      taskId,
      columnId,
      previousTaskId,
      nextTaskId,
    });
  const getTexts = async (columnId = columns[0]) =>
    (await boards.getBoard(owner, teamId)).tasks
      .filter((task) => task.columnId === columnId)
      .map(({ text }) => text);

  it("adds tasks at the end, also many at once", async () => {
    const first = await add("first");
    await add("second");
    await move(first, null, null);
    await Promise.all(Array.from({ length: 5 }, (_, i) => add(`new ${i}`)));

    const texts = await getTexts();
    expect(texts.slice(0, 2)).toEqual(["second", "first"]);
    expect(texts.slice(2).sort()).toEqual(
      [0, 1, 2, 3, 4].map((i) => `new ${i}`),
    );
    const tasks = await prisma.task.findMany({ where: { team_id: teamId } });
    expect(new Set(tasks.map(({ order }) => order)).size).toBe(7);
  });

  it("moves a task and leaves the others alone", async () => {
    const [a, b, c] = [await add("a"), await add("b"), await add("c")];
    await setOrders({ [a]: 100, [b]: 200, [c]: 300 });
    const other = await add("other", columns[1]);

    expect((await move(c, a, b)).orders).toEqual([{ id: c, order: 150 }]);
    expect(await getTexts()).toEqual(["a", "c", "b"]);

    await move(other, null, a);
    await move(a, null, null, columns[1]);
    expect(await getTexts()).toEqual(["other", "c", "b"]);
    expect(await getTexts(columns[1])).toEqual(["a"]);

    const untouched = await prisma.task.findUniqueOrThrow({ where: { id: b } });
    expect(untouched).toMatchObject({ order: 200, updated_at: LONG_AGO });
  });

  it.each([
    ["there is no room", { a: 100, b: 100.001, c: 300 }, ["a", "c", "b"]],
    [
      "the numbers are too big",
      { a: 1, b: MAX_TASK_ORDER, c: 2 },
      ["a", "b", "c"],
    ],
  ])("spreads the column out when %s, without marking the others as edited", async (_name, orders, expected) => {
    const [a, b, c] = [await add("a"), await add("b"), await add("c")];
    const elsewhere = await add("elsewhere", columns[1]);
    await setOrders({
      [a]: orders.a,
      [b]: orders.b,
      [c]: orders.c,
      [elsewhere]: 7,
    });

    const toEnd = expected[2] === "c";
    await move(c, toEnd ? b : a, toEnd ? null : b);

    expect(await getTexts()).toEqual(expected);
    const tasks = await prisma.task.findMany({
      where: { column_id: columns[0] },
      orderBy: { order: "asc" },
    });
    expect(tasks.map(({ order }) => order)).toEqual(
      [1, 2, 3].map((i) => i * TASK_ORDER_STEP),
    );
    for (const { description, updated_at } of tasks) {
      if (description !== "c") expect(updated_at).toEqual(LONG_AGO);
    }
    expect(
      await prisma.task.findUniqueOrThrow({ where: { id: elsewhere } }),
    ).toMatchObject({ order: 7 });
  });

  it("gives different places to tasks dropped in one gap at once", async () => {
    const [top, bottom] = [await add("top"), await add("bottom")];
    const moved = await Promise.all(
      Array.from({ length: 5 }, (_, i) => add(`moved ${i}`, columns[1])),
    );

    const results = await Promise.all(moved.map((id) => move(id, top, bottom)));

    const texts = await getTexts();
    expect(texts[0]).toBe("top");
    expect(texts.at(-1)).toBe("bottom");
    expect(texts).toHaveLength(7);
    const orders = results.flatMap(({ orders }) => orders);
    expect(new Set(orders.map(({ order }) => order)).size).toBe(5);
  });

  it("does not move a task of another team", async () => {
    const task = await add("own");

    await expect(
      moveTask(prisma, randomUUID(), {
        moveId: randomUUID(),
        taskId: task,
        columnId: columns[1],
        previousTaskId: null,
        nextTaskId: null,
      }),
    ).rejects.toThrow();
    expect(await getTexts()).toEqual(["own"]);
  });

  it("puts the tasks of deleted columns at the end, in their order", async () => {
    await add("default");
    for (const [text, column] of [
      ["third 1", 2],
      ["second 2", 1],
      ["second 1", 1],
    ] as const) {
      await add(text, columns[column]);
    }
    const board = await boards.getBoard(owner, teamId);
    const findId = (text: string) =>
      board.tasks.find((task) => task.text === text)?.id ?? "";
    await move(findId("second 1"), null, findId("second 2"), columns[1]);

    await boards.editBoard(
      owner,
      {
        defaultColumnId: columns[0],
        columns: board.columns.filter(({ id }) => id === columns[0]),
      },
      teamId,
    );

    expect(await getTexts()).toEqual([
      "default",
      "second 1",
      "second 2",
      "third 1",
    ]);
  });
});
