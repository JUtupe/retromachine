import type { User as PrismaUser } from "generated/prisma/client";
import { MAX_COLUMN_NAME_LENGTH } from "shared/model/limits";
import type { RetroColumn, User } from "shared/model/retro/retroRoom.interface";
import { WARMUP_DRAW_MS } from "shared/model/warmup/warmup";
import { present } from "../../../test/helpers";
import { RetroRoom } from "../domain/model/retroRoom.object";
import { COUNTDOWN_MS, createWarmupState } from "../domain/model/warmup.object";
import { RetroRoomPersistence } from "../domain/retro-room.persistence";
import { ReactionRelay } from "./reaction.relay";
import { RetroGateway } from "./retro.gateway";
import { SimilarCardsFinder } from "./similar-cards.finder";
import { WarmupRunner } from "./warmup.runner";

jest.mock("../../prisma/prisma.service", () => ({ PrismaService: class {} }));
jest.mock("shared/model/retro/ErrorTypes", () => ({ ErrorTypes: {} }), {
  virtual: true,
});

const createColumn = (id: string, name = id): RetroColumn => ({
  id,
  name,
  description: "",
  teamCardsAmount: 0,
  isWriting: false,
});

const createRoomUser = (role: User["role"]): User => ({
  userId: "user-id",
  avatar_link: "",
  role,
  isReady: false,
  isCreatingTask: false,
  writingInColumns: new Set(),
});

const createAccessService = () => ({
  register: jest.fn(),
  unregister: jest.fn(),
  flushBroadcasts: jest.fn().mockResolvedValue(undefined),
});

describe("retrospective restart recovery", () => {
  const columns = [
    {
      id: "column",
      name: "Good",
      description: "",
      isWriting: false,
      teamCardsAmount: 0,
    },
  ];
  let saved: unknown;
  let database: any;
  let gateway: RetroGateway;
  let persistence: RetroRoomPersistence;
  let emit: jest.Mock;

  beforeEach(() => {
    saved = null;
    database = {
      retrospective: {
        update: jest.fn(async ({ data }) => {
          if (data.room_state)
            saved = JSON.parse(JSON.stringify(data.room_state));
        }),
        findMany: jest.fn(async () => [
          { id: "retro", team_id: "team", room_state: saved },
        ]),
        updateMany: jest.fn(async () => ({ count: 0 })),
      },
    };
    persistence = new RetroRoomPersistence(database);
    gateway = new RetroGateway(
      database,
      {} as any,
      persistence,
      createAccessService() as any,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    emit = jest.fn();
    gateway.server = { to: () => ({ emit }) } as any;
  });

  it("restores durable state into a new backend without restoring socket presence", async () => {
    const room = await gateway.addRetroRoom("retro", "team", columns);
    room.cards = [
      {
        id: "a",
        text: "Keep this",
        authorId: "user",
        columnId: "column",
        parentCardId: null,
      },
      {
        id: "b",
        text: "Grouped",
        authorId: "user",
        columnId: "column",
        parentCardId: "a",
      },
    ];
    room.changeState("discuss");
    room.timerEnds = Date.now() + 60000;
    room.votes = [{ voterId: "user", parentCardId: "a" }];
    room.maxVotes = 5;
    room.slotMachineVisible = true;
    room.highlightedUserId = "user";
    room.userIdsQueue.add("other");
    room.tasks = [
      {
        id: "task",
        description: "Follow up",
        owner_id: "user",
        parentCardId: "a",
        created_at: new Date(),
        updated_at: new Date(),
      } as any,
    ];
    expect(typeof room.getSnapshot().tasks[0].created_at).toBe("string");
    expect(typeof room.getSnapshot().tasks[0].updated_at).toBe("string");
    await gateway["emitRoomSync"](room);

    const restarted = new RetroGateway(
      database,
      {} as any,
      new RetroRoomPersistence(database),
      createAccessService() as any,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    await restarted.restoreRooms();
    const restored = present(restarted["retroRooms"].get("retro"));
    expect(JSON.parse(JSON.stringify(restored.getSnapshot()))).toEqual(saved);
    expect(restored.connectedUsers.size).toBe(0);
    expect(restored.userIdsQueue).toEqual(new Set(["other"]));
    expect(restored.getRoomSyncData().tasks[0].parentCardId).toBe("a");
    expect(database.retrospective.findMany).toHaveBeenCalledWith({
      where: { is_running: true },
    });
  });

  it("serializes writes and only broadcasts persisted snapshots", async () => {
    const room = await gateway.addRetroRoom("retro", "team", columns);
    room.connectedUsers.set("socket-id", createRoomUser("USER"));
    let release = () => {};
    database.retrospective.update.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    room.maxVotes = 4;
    const first = gateway["emitRoomSync"](room);
    room.maxVotes = 6;
    const second = gateway["emitRoomSync"](room);
    await new Promise(setImmediate);
    expect(emit).not.toHaveBeenCalled();
    expect(database.retrospective.update).toHaveBeenCalledTimes(2);
    release();
    await Promise.all([first, second]);
    expect(emit.mock.calls.map((call) => call[1].maxVotes)).toEqual([4, 6]);
    expect((saved as any).maxVotes).toBe(6);
  });

  it("finishes and persists a draw restored before its deadline", async () => {
    jest.useFakeTimers();
    try {
      const room = new RetroRoom("retro", "team", columns, createWarmupState());
      present(room.warmup).startDraw();
      await persistence.persist(room);
      await jest.advanceTimersByTimeAsync(1000);

      await gateway.restoreRooms();
      const restored = present(gateway["retroRooms"].get(room.id));
      restored.connectedUsers.set("socket-id", createRoomUser("USER"));
      expect(present(restored.warmup).toState().status).toBe("drawing");

      await jest.advanceTimersByTimeAsync(WARMUP_DRAW_MS - 1001);
      expect(present(restored.warmup).toState().status).toBe("drawing");
      expect(emit).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(1);
      expect(present(restored.warmup).toState().status).toBe("revealed");
      expect(emit).toHaveBeenCalledWith(
        "event_room_sync",
        expect.objectContaining({
          warmup: expect.objectContaining({ status: "revealed" }),
        }),
      );
      expect(
        (saved as ReturnType<RetroRoom["getSnapshot"]>).warmupGame?.status,
      ).toBe("revealed");
    } finally {
      jest.useRealTimers();
    }
  });

  it("ends a restored round whose players are gone", async () => {
    jest.useFakeTimers();
    try {
      const room = new RetroRoom(
        "retro",
        "team",
        columns,
        createWarmupState("coconuts"),
      );
      present(room.warmup).startGame(["first", "second"]);
      await persistence.persist(room);

      await gateway.restoreRooms();
      await jest.advanceTimersByTimeAsync(60_000);

      const restored = present(gateway["retroRooms"].get(room.id));
      expect(present(restored.warmup).toState().status).toBe("finished");
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not broadcast when saving fails", async () => {
    const room = new RetroRoom("retro", "team", columns);
    database.retrospective.update.mockRejectedValueOnce(
      new Error("Database unavailable"),
    );
    await expect(gateway["emitRoomSync"](room)).rejects.toThrow(
      "Database unavailable",
    );
    expect(emit).not.toHaveBeenCalled();
  });

  it("marks missing and corrupted snapshots as not running and restores the others", async () => {
    const validRoom = new RetroRoom("valid", "team", columns);
    database.retrospective.findMany.mockResolvedValueOnce([
      { id: "missing", team_id: "team", room_state: null },
      { id: "corrupted", team_id: "team", room_state: { version: 999 } },
      {
        id: "valid",
        team_id: "team",
        room_state: validRoom.getSnapshot(),
      },
    ]);

    await gateway.restoreRooms();

    expect(gateway["retroRooms"].has("missing")).toBe(false);
    expect(gateway["retroRooms"].has("corrupted")).toBe(false);
    expect(gateway["retroRooms"].has("valid")).toBe(true);
    expect(database.retrospective.updateMany).toHaveBeenCalledWith({
      where: { id: "missing" },
      data: { is_running: false },
    });
    expect(database.retrospective.updateMany).toHaveBeenCalledWith({
      where: { id: "corrupted" },
      data: { is_running: false },
    });
  });

  it("closes a room after its pending persistence write failed", async () => {
    const room = new RetroRoom("retro", "team", columns);
    gateway["retroRooms"].set(room.id, room);
    persistence["pendingWrites"].set(
      room.id,
      Promise.reject(new Error("Database unavailable")),
    );
    const disconnectSockets = jest.fn();
    gateway.server = {
      to: () => ({ emit, disconnectSockets }),
    } as any;

    await gateway.closeRoom(room);

    expect(database.retrospective.updateMany).toHaveBeenCalledWith({
      where: { id: room.id },
      data: { is_running: false, room_state: expect.any(Object) },
    });
    expect(gateway["retroRooms"].has(room.id)).toBe(false);
    expect(disconnectSockets).toHaveBeenCalledWith(true);
  });

  it("closes a room whose retrospective was already deleted with its team", async () => {
    const room = new RetroRoom("retro", "team", columns);
    gateway["retroRooms"].set(room.id, room);
    const disconnectSockets = jest.fn();
    gateway.server = {
      to: () => ({ emit, disconnectSockets }),
    } as any;
    database.retrospective.updateMany.mockResolvedValue({ count: 0 });

    await expect(gateway.handleTeamDeleted("team")).resolves.toBeUndefined();

    expect(gateway["retroRooms"].has(room.id)).toBe(false);
    expect(disconnectSockets).toHaveBeenCalledWith(true);
  });
});

describe("RetroGateway column editing", () => {
  const socket = { id: "socket-id" } as never;
  let gateway: RetroGateway;
  let room: RetroRoom;
  let emit: jest.Mock;
  let persist: jest.Mock;

  beforeEach(() => {
    persist = jest.fn().mockResolvedValue(undefined);
    gateway = new RetroGateway(
      {} as never,
      {} as never,
      { persist } as never,
      createAccessService() as any,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    room = new RetroRoom("retro-id", "team-id", [
      createColumn("first"),
      createColumn("second"),
    ]);
    emit = jest.fn();
    gateway.server = { to: jest.fn(() => ({ emit })) } as never;

    const internals = gateway as unknown as {
      users: Map<string, { roomId: string; teamId: string; user: PrismaUser }>;
      retroRooms: Map<string, RetroRoom>;
    };
    internals.users.set("socket-id", {
      roomId: room.id,
      teamId: room.teamId,
      user: { id: "user-id" } as PrismaUser,
    });
    internals.retroRooms.set(room.id, room);
  });

  const connectAs = (role: User["role"]) => {
    room.connectedUsers.set("socket-id", createRoomUser(role));
  };

  it.each([
    "ADMIN",
    "OWNER",
  ] as const)("changes a column name for %s and emits only its dedicated event", async (role) => {
    connectAs(role);

    await gateway.handleChangeColumnName(socket, {
      columnId: "first",
      name: `  ${"x".repeat(40)}  `,
    });

    expect(room.retroColumns[0].name).toBe("x".repeat(40));
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith("event_column_name_changed", {
      columnId: "first",
      name: "x".repeat(40),
    });
    expect(emit).not.toHaveBeenCalledWith("event_room_sync", expect.anything());
  });

  it.each([
    ["name", "handleChangeColumnName", { columnId: "first", name: "New" }],
    [
      "description",
      "handleChangeColumnDescription",
      { columnId: "first", description: "New" },
    ],
    [
      "order",
      "handleReorderColumns",
      { fromColumnId: "first", toColumnId: "second" },
    ],
  ] as const)("saves a changed %s before the others see it", async (_change, command, payload) => {
    connectAs("ADMIN");
    const change = () => gateway[command](socket, payload as never);
    let saved: unknown;
    persist.mockImplementationOnce(async () => {
      expect(emit).not.toHaveBeenCalled();
      saved = structuredClone(room.getSnapshot().retroColumns);
    });
    const before = structuredClone(room.getSnapshot().retroColumns);

    await change();

    expect(saved).toEqual(room.getSnapshot().retroColumns);
    expect(saved).not.toEqual(before);
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it("does not announce a column change that could not be saved", async () => {
    connectAs("ADMIN");
    persist.mockRejectedValueOnce(new Error("Database unavailable"));

    await expect(
      gateway.handleChangeColumnName(socket, {
        columnId: "first",
        name: "New",
      }),
    ).rejects.toThrow("Database unavailable");

    expect(emit).not.toHaveBeenCalled();
  });

  it("limits a column name like when the retro is created", async () => {
    connectAs("ADMIN");

    await gateway.handleChangeColumnName(socket, {
      columnId: "first",
      name: "x".repeat(MAX_COLUMN_NAME_LENGTH + 1),
    });

    expect(room.retroColumns[0].name).toHaveLength(MAX_COLUMN_NAME_LENGTH);
  });

  it("changes and limits a column description", async () => {
    connectAs("ADMIN");

    await gateway.handleChangeColumnDescription(socket, {
      columnId: "first",
      description: `  ${"x".repeat(1100)}  `,
    });

    expect(room.retroColumns[0].description).toHaveLength(1000);
    expect(emit).toHaveBeenCalledWith(
      "event_column_description_changed",
      expect.objectContaining({ columnId: "first" }),
    );
  });

  it("reorders columns and emits the authoritative order", async () => {
    connectAs("OWNER");

    await gateway.handleReorderColumns(socket, {
      fromColumnId: "first",
      toColumnId: "second",
    });

    expect(room.retroColumns.map((column) => column.id)).toEqual([
      "second",
      "first",
    ]);
    expect(emit).toHaveBeenCalledWith("event_columns_reordered", {
      columnIds: ["second", "first"],
    });
  });

  it.each(["USER"] as const)("rejects column changes for %s", async (role) => {
    connectAs(role);
    await gateway.handleChangeColumnName(socket, {
      columnId: "first",
      name: "changed",
    });

    expect(room.retroColumns[0].name).toBe("first");
    expect(emit).not.toHaveBeenCalled();
  });

  it.each([
    "group",
    "vote",
    "discuss",
  ] as const)("rejects column changes during %s", async (roomState) => {
    connectAs("ADMIN");
    room.roomState = roomState;
    await gateway.handleChangeColumnDescription(socket, {
      columnId: "first",
      description: "changed",
    });

    expect(room.retroColumns[0].description).toBe("");
    expect(emit).not.toHaveBeenCalled();
  });

  it("rejects empty names and invalid column ids", async () => {
    connectAs("ADMIN");

    await gateway.handleChangeColumnName(socket, {
      columnId: "first",
      name: "   ",
    });
    await gateway.handleChangeColumnDescription(socket, {
      columnId: "missing",
      description: "changed",
    });
    await gateway.handleReorderColumns(socket, {
      fromColumnId: "first",
      toColumnId: "missing",
    });

    expect(room.retroColumns[0].name).toBe("first");
    expect(emit).not.toHaveBeenCalled();
  });
});

describe("RetroGateway action point authorization", () => {
  const client = { id: "socket-id", emit: jest.fn() } as any;
  let gateway: RetroGateway;
  let database: any;
  let room: RetroRoom;
  let emit: jest.Mock;
  let persist: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    database = {
      teamUsers: { findFirst: jest.fn(async () => ({ user_id: "owner-id" })) },
      board: {
        findUnique: jest.fn(async () => ({ default_column_id: "column-id" })),
      },
      task: {
        create: jest.fn(async () => ({
          id: "task-id",
          description: "Follow up",
          owner_id: null,
          created_at: new Date(),
          updated_at: new Date(),
        })),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    persist = jest.fn();
    gateway = new RetroGateway(
      database,
      {} as any,
      { persist, recoverRunningRooms: jest.fn() } as any,
      createAccessService() as any,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    room = new RetroRoom("retro-id", "team-id", [createColumn("column-id")]);
    room.connectedUsers.set(client.id, {
      ...createRoomUser("USER"),
      userId: "actor-id",
    });
    (gateway as any).retroRooms.set(room.id, room);
    (gateway as any).users.set(client.id, {
      user: { id: "actor-id" },
      teamId: room.teamId,
      roomId: room.id,
    });
    emit = jest.fn();
    gateway.server = { to: jest.fn(() => ({ emit })) } as any;
  });

  it("allows an unassigned action point", async () => {
    await gateway.handleAddTask(client, {
      description: "Follow up",
      ownerId: null,
    } as any);

    expect(database.teamUsers.findFirst).not.toHaveBeenCalled();
    expect(database.task.create).toHaveBeenCalledWith({
      data: {
        description: "Follow up",
        owner_id: null,
        retro_id: room.id,
        team_id: room.teamId,
        column_id: "column-id",
      },
    });
    expect(emit).toHaveBeenCalledWith("event_room_sync", expect.any(Object));
  });

  it("rejects an action point owner outside the team before writing", async () => {
    database.teamUsers.findFirst.mockResolvedValue(null);
    await gateway.handleAddTask(client, {
      description: "Follow up",
      ownerId: "foreign-user",
    } as any);

    expect(database.teamUsers.findFirst).toHaveBeenCalledWith({
      where: { team_id: room.teamId, user_id: "foreign-user" },
      select: { user_id: true },
    });
    expect(database.task.create).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
    expect(client.emit).toHaveBeenCalledWith(
      "error",
      expect.objectContaining({ message: "Task command rejected" }),
    );
  });

  it("scopes action point updates and deletes to both team and retrospective", async () => {
    database.task.update.mockRejectedValue(new Error("missing"));
    database.task.delete.mockRejectedValue(new Error("missing"));

    await gateway.handleUpdateTask(client, {
      taskId: "foreign-task",
      description: "changed",
      ownerId: null,
    } as any);
    await gateway.handleDeleteTask(client, { taskId: "foreign-task" } as any);

    expect(database.task.update).toHaveBeenCalledWith({
      data: { description: "changed", owner_id: null },
      where: { id: "foreign-task", team_id: room.teamId, retro_id: room.id },
    });
    expect(database.task.delete).toHaveBeenCalledWith({
      where: { id: "foreign-task", team_id: room.teamId, retro_id: room.id },
    });
    expect(emit).not.toHaveBeenCalled();
  });
});

describe("RetroGateway warmup", () => {
  const admin = { id: "admin-socket" } as never;
  const member = { id: "member-socket" } as never;
  let gateway: RetroGateway;
  let room: RetroRoom;
  let emit: jest.Mock;

  const emitted = (event: string) =>
    emit.mock.calls.filter(([name]) => name === event).map(([, data]) => data);
  const progress = (overrides: object = {}) => ({
    roundId: present(present(room.warmup).toState().round).id,
    seq: 1,
    state: "playing" as const,
    score: 10,
    x: 0.5,
    y: 0,
    ...overrides,
  });

  beforeEach(() => {
    jest.useFakeTimers();
    gateway = new RetroGateway(
      {} as never,
      {} as never,
      { persist: jest.fn().mockResolvedValue(undefined) } as never,
      createAccessService() as never,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    emit = jest.fn();
    gateway.server = { to: () => ({ emit }) } as never;
    room = new RetroRoom("retro-id", "team-id", [], createWarmupState("pump"));
    gateway["retroRooms"].set(room.id, room);
    for (const [socketId, userId, role] of [
      ["admin-socket", "admin", "ADMIN"],
      ["member-socket", "member", "USER"],
    ] as const) {
      gateway["users"].set(socketId, {
        roomId: room.id,
        teamId: room.teamId,
        user: { id: userId } as PrismaUser,
      });
      room.connectedUsers.set(socketId, { ...createRoomUser(role), userId });
    }
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("lets only the facilitator draw and start a game", async () => {
    await gateway.handleStartWarmupDraw(member, {});
    await gateway.handleStartWarmupGame(member, {});
    expect(present(room.warmup).toState().status).toBe("revealed");
    expect(emit).not.toHaveBeenCalled();

    await gateway.handleStartWarmupDraw(admin, {});
    expect(emitted("event_room_sync").at(-1).warmup.status).toBe("drawing");
    await jest.advanceTimersByTimeAsync(WARMUP_DRAW_MS);
    expect(emitted("event_room_sync").at(-1).warmup.status).toBe("revealed");

    await gateway.handleStartWarmupGame(admin, {});
    const { status, round } = emitted("event_room_sync").at(-1).warmup;
    expect(status).toBe("playing");
    expect(round.players.map((player: User) => player.userId)).toEqual([
      "admin",
      "member",
    ]);
  });

  it("lets everyone skip a game", async () => {
    await gateway.handleToggleWarmupSkip(member, { gameId: "crank" });

    expect(emitted("event_room_sync").at(-1).warmup.skippedGames).toEqual({
      member: "crank",
    });
  });

  it("sends the moves of all players together and then the winner", async () => {
    await gateway.handleStartWarmupGame(admin, {});
    await jest.advanceTimersByTimeAsync(COUNTDOWN_MS);
    emit.mockClear();

    await gateway.handleWarmupProgress(admin, progress());
    await gateway.handleWarmupProgress(member, progress({ score: 20 }));
    await jest.advanceTimersByTimeAsync(200);
    expect(emitted("event_warmup_progress")).toEqual([
      {
        roundId: present(present(room.warmup).toState().round).id,
        players: [
          expect.objectContaining({ userId: "admin", score: 10 }),
          expect.objectContaining({ userId: "member", score: 20 }),
        ],
      },
    ]);

    await gateway.handleWarmupProgress(
      member,
      progress({ seq: 2, state: "finished", score: 100 }),
    );
    expect(emitted("event_room_sync").at(-1).warmup.status).toBe("finished");
    emit.mockClear();
    await jest.advanceTimersByTimeAsync(10_000);
    expect(emit).not.toHaveBeenCalled();
  });

  it("ignores warmup commands after the warmup", async () => {
    room.changeState("reflection");

    await gateway.handleStartWarmupDraw(admin, {});
    await gateway.handleStartWarmupGame(admin, {});
    await gateway.handleToggleWarmupSkip(admin, { gameId: "pump" });

    expect(emit).not.toHaveBeenCalled();
  });
});
