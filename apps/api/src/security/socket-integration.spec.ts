import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { PORT_METADATA } from "@nestjs/websockets/constants";
import type { Reaction } from "shared/model/retro/reactions";
import type {
  ReactionsEvent,
  RoomSyncEvent,
} from "shared/model/retro/retro.events";
import type { Namespace } from "socket.io";
import { io, type Socket } from "socket.io-client";
import { type PrismaArgs, present } from "../../test/helpers";
import { AccessTokenService } from "../auth/session/access-token.service";
import { BoardGateway } from "../board/application/board.gateway";
import { PokerGateway } from "../poker/application/poker.gateway";
import { PrismaService } from "../prisma/prisma.service";
import { ReactionRelay } from "../retro/application/reaction.relay";
import { RetroGateway } from "../retro/application/retro.gateway";
import { WarmupRunner } from "../retro/application/warmup.runner";
import { RetroRoomPersistence } from "../retro/domain/retro-room.persistence";
import { SecurityModule } from "./security.module";
import { TeamSocketAccessService } from "./team-socket-access.service";

jest.mock("../prisma/prisma.service", () => ({ PrismaService: class {} }));
jest.mock("shared/model/retro/ErrorTypes", () => ({ ErrorTypes: {} }), {
  virtual: true,
});

type Role = "ADMIN" | "USER" | "OWNER";
type GatewayName = "board" | "retro" | "poker";
const once = <T>(socket: Socket, event: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error(`Timed out waiting for ${event}`));
    }, 3000);
    const listener = (value: T) => {
      clearTimeout(timeout);
      resolve(value);
    };
    socket.once(event, listener);
  });

describe("team authorization through real Socket.IO gateways", () => {
  let app: INestApplication;
  let baseUrl: string;
  let access: TeamSocketAccessService;
  let memberships: Map<string, Role>;
  let clients: Socket[];
  const task = {
    id: "task-a",
    team_id: "team-a",
    retro_id: null,
    column_id: "column-a",
    owner_id: null,
    description: "Original",
    order: 65536,
    created_at: new Date(),
    updated_at: new Date(),
  };
  const prisma = {
    user: { findUnique: jest.fn(), findFirst: jest.fn() },
    teamUsers: { findUnique: jest.fn(), findFirst: jest.fn() },
    boardColumn: { findFirst: jest.fn() },
    task: { update: jest.fn(), delete: jest.fn(), create: jest.fn() },
    // The poker gateway loads and stores the team's last deck.
    team: { findUnique: jest.fn(), updateMany: jest.fn() },
    pokerDeck: { findFirst: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    clients = [];
    memberships = new Map([
      ["team-a:user-a", "ADMIN"],
      ["team-b:user-a", "USER"],
    ]);
    const lookupUser = ({ where, include }: PrismaArgs) => {
      const id = where.id ?? where.google_id;
      const role = memberships.get(`${include.TeamUsers.where.team_id}:${id}`);
      return {
        id,
        google_id: id,
        nick: "Member",
        avatar_link: "",
        TeamUsers: role ? [{ role }] : [],
      };
    };
    prisma.user.findUnique.mockImplementation(lookupUser);
    prisma.team.findUnique.mockResolvedValue({ poker_deck_id: null });
    prisma.team.updateMany.mockResolvedValue({ count: 1 });
    prisma.pokerDeck.findFirst.mockResolvedValue(null);
    prisma.user.findFirst.mockImplementation(lookupUser);
    prisma.teamUsers.findUnique.mockImplementation(({ where }) => {
      const key = where.team_id_user_id;
      const role = memberships.get(`${key.team_id}:${key.user_id}`);
      return role ? { role } : null;
    });
    prisma.teamUsers.findFirst.mockImplementation(({ where }) =>
      memberships.has(`${where.team_id}:${where.user_id}`)
        ? { user_id: where.user_id }
        : null,
    );
    prisma.boardColumn.findFirst.mockImplementation(({ where }) =>
      where.id === `column-${where.team_id.slice(-1)}`
        ? { id: where.id }
        : null,
    );
    prisma.task.update.mockImplementation(({ where, data }) => {
      if (where.id !== task.id || where.team_id !== task.team_id)
        throw new Error("No matching task");
      return { ...task, ...data };
    });
    const gateways = [BoardGateway, RetroGateway, PokerGateway];
    for (const gateway of gateways)
      Reflect.defineMetadata(PORT_METADATA, 0, gateway);
    const module = await Test.createTestingModule({
      imports: [SecurityModule],
      providers: [
        ...gateways,
        WarmupRunner,
        ReactionRelay,
        {
          provide: AccessTokenService,
          useValue: {
            assertSession: jest.fn().mockResolvedValue(undefined),
            validateClaims: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            // In these tests the token is simply the id of the user.
            verify: (token: string) => ({
              exp: Math.floor(Date.now() / 1000) + 900,
              sid: "session",
              user: { id: token, google_id: token },
            }),
          },
        },
        {
          provide: RetroRoomPersistence,
          useValue: {
            persist: jest.fn().mockResolvedValue(undefined),
            finish: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    })
      .overrideProvider(AccessTokenService)
      .useValue({
        assertSession: jest.fn().mockResolvedValue(undefined),
        validateClaims: jest.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = module.createNestApplication();
    app.useLogger(false);
    access = app.get(TeamSocketAccessService);
    await app.get(RetroGateway).addRetroRoom("retro-a", "team-a", [
      {
        id: "one",
        name: "One",
        description: "",
        teamCardsAmount: 0,
        isWriting: false,
      },
      {
        id: "two",
        name: "Two",
        description: "",
        teamCardsAmount: 0,
        isWriting: false,
      },
    ]);
    await app.listen(0, "127.0.0.1");
    baseUrl = await app.getUrl();
  });

  afterEach(async () => {
    for (const client of clients) client.disconnect();
    await app?.close();
    for (const gateway of [BoardGateway, RetroGateway, PokerGateway])
      Reflect.defineMetadata(PORT_METADATA, 3001, gateway);
  });

  const connect = async (
    namespace: GatewayName,
    team = "team-a",
    forceNew = true,
    userId = "user-a",
  ) => {
    const socket = io(`${baseUrl}/${namespace}`, {
      autoConnect: false,
      reconnection: false,
      forceNew,
      transports: ["websocket"],
      extraHeaders: { Authorization: userId },
      query: { retro_id: "retro-a", team_id: team },
    });
    clients.push(socket);
    const ready = once(
      socket,
      {
        board: "event_board_sync",
        poker: "event_poker_sync",
        retro: "event_room_sync",
      }[namespace],
    );
    socket.connect();
    await ready;
    return socket;
  };

  it.each([
    "board",
    "retro",
    "poker",
  ] as const)("disconnects revoked %s recipients before sending a room broadcast", async (namespace) => {
    const socket = await connect(namespace);
    const event = jest.fn();
    socket.on("revoked-broadcast", event);
    app.get(AccessTokenService).assertSession = jest
      .fn()
      .mockRejectedValue(new Error("session revoked"));
    const disconnected = once(socket, "disconnect");
    const gateway = app.get<BoardGateway | RetroGateway | PokerGateway>(
      { board: BoardGateway, retro: RetroGateway, poker: PokerGateway }[
        namespace
      ],
    );
    (gateway.server as unknown as Namespace).emit("revoked-broadcast", {
      private: true,
    });
    await disconnected;
    expect(event).not.toHaveBeenCalled();
  });

  it("delivers close_room before disconnecting its authorized recipients", async () => {
    const socket = await connect("retro");
    const closing = once(socket, "event_close_room");
    const gateway = app.get(RetroGateway);
    await gateway.closeRoom(present(gateway["retroRooms"].get("retro-a")));
    await closing;
  });

  it("saves everyone who enters the room and keeps them after they leave", async () => {
    const persistence = app.get(RetroRoomPersistence);
    const socket = await connect("retro");
    expect(persistence.persist).toHaveBeenLastCalledWith(room());
    const left = once(socket, "disconnect");
    socket.disconnect();
    await left;
    await new Promise(setImmediate);

    await app.get(RetroGateway).handleTeamUserRemoved("team-a", "user-a");

    expect(room().connectedUsers.size).toBe(0);
    expect(room().getSnapshot().attendance).toEqual({
      userIds: ["user-a"],
      isComplete: true,
    });
  });

  it("keeps a user in the room when only one of their two tabs closes", async () => {
    const first = await connect("retro");
    const second = await connect("retro");
    await barrier(first);

    first.disconnect();
    while (room().connectedUsers.size > 1) await new Promise(setImmediate);

    await barrier(second);
    expect(room().getUsers()).toEqual([
      expect.objectContaining({ userId: "user-a" }),
    ]);
  });

  it("sends a card only to its author until the grouping starts", async () => {
    memberships.set("team-a:user-b", "USER");
    const author = await connect("retro");
    const other = await connect("retro", "team-a", true, "user-b");
    const received: RoomSyncEvent[] = [];
    other.on("event_room_sync", (sync) => received.push(sync));
    const secret = expect.objectContaining({ text: "Secret" });
    const nextSync = (socket: Socket, matches: (s: RoomSyncEvent) => boolean) =>
      new Promise<RoomSyncEvent>((resolve) => {
        socket.on("event_room_sync", (sync: RoomSyncEvent) => {
          if (matches(sync)) resolve(sync);
        });
      });
    const hasCard = (sync: RoomSyncEvent) =>
      sync.retroColumns[0].teamCardsAmount === 1;

    const synced = [author, other].map((it) => nextSync(it, hasCard));
    author.emit("command_create_card", {
      id: "card",
      columnId: "one",
      text: "Secret",
    });
    const [forAuthor, forOther] = await Promise.all(synced);
    expect(forAuthor.cards).toEqual([secret]);
    expect(forOther.cards).toEqual([]);

    await barrier(other);
    expect(JSON.stringify(received)).not.toContain("Secret");

    const grouping = nextSync(other, (sync) => sync.roomState === "group");
    author.emit("command_room_state", { roomState: "group" });
    expect((await grouping).cards).toEqual([secret]);

    // Going back hides it again, also when somebody leaves.
    const reflecting = nextSync(
      other,
      (sync) => sync.roomState === "reflection" && sync.users.length === 1,
    );
    author.emit("command_room_state", { roomState: "reflection" });
    await nextSync(author, (sync) => sync.roomState === "reflection");
    author.disconnect();
    expect((await reflecting).cards).toEqual([]);
  });

  it("shows reactions to the team, but only when it groups or discusses", async () => {
    memberships.set("team-a:user-b", "USER");
    const author = await connect("retro", "team-a", true, "user-b");
    const other = await connect("retro");
    const received: ReactionsEvent[] = [];
    other.on("event_reactions", (event) => received.push(event));
    const grouping = new Promise<void>((resolve) => {
      author.on("event_room_sync", ({ roomState }: RoomSyncEvent) => {
        if (roomState === "group") resolve();
      });
    });
    const tomato: Reaction = {
      type: "tomato",
      target: { type: "user", userId: "user-a" },
    };

    author.emit("command_react", { reaction: { type: "record" } });
    await barrier(author);
    // There has to be something to group.
    other.emit("command_create_card", {
      id: "card",
      columnId: "one",
      text: "Card",
    });
    other.emit("command_room_state", { roomState: "group" });
    await grouping;
    const shown = once(other, "event_reactions");
    author.emit("command_react", { reaction: tomato });
    // Someone who writes their own messages cannot react as another person.
    author.emit("command_react", {
      reaction: { type: "clap" },
      userId: "user-a",
    });
    await shown;

    expect(received.flatMap(({ reactions }) => reactions)).toEqual([
      { userId: "user-b", reaction: tomato },
      { userId: "user-b", reaction: { type: "clap" } },
    ]);

    // The last one of the team joins with the same thing.
    const together = once(other, "event_reactions");
    other.emit("command_react", { reaction: tomato });
    await together;
    expect(received.map(({ teamReactions }) => teamReactions)).toEqual([
      [],
      ["tomato"],
    ]);
  });

  it("does not count a rejected connection as a participant", async () => {
    app.get(AccessTokenService).assertSession = jest
      .fn()
      .mockRejectedValue(new Error("session revoked"));
    const socket = io(`${baseUrl}/retro`, {
      reconnection: false,
      forceNew: true,
      transports: ["websocket"],
      extraHeaders: { Authorization: "user-a" },
      query: { retro_id: "retro-a" },
    });
    clients.push(socket);
    await once(socket, "disconnect");
    expect(room().participantIds.size).toBe(0);
  });

  it.each([
    "board",
    "poker",
    "retro",
  ] as const)("rejects the next %s command after membership disappears", async (namespace) => {
    const socket = await connect(namespace);
    memberships.delete("team-a:user-a");
    const disconnected = once(socket, "disconnect");
    const commands = {
      board: ["command_delete_task", { taskId: "task-a" }],
      poker: ["command_select_card", { card: "1" }],
      retro: ["command_delete_action_point", { taskId: "task-a" }],
    };
    const [command, payload] = commands[namespace];
    socket.emit(command as string, payload);
    await disconnected;
    expect(prisma.task.delete).not.toHaveBeenCalled();
  });

  it("rejects a foreign-team task through the Board event boundary and accepts an own task", async () => {
    const foreign = await connect("board", "team-b");
    const rejected = once(foreign, "error");
    foreign.emit("command_update_task", {
      taskId: "task-a",
      ownerId: null,
      text: "Attack",
    });
    await rejected;
    expect(prisma.task.update.mock.results.at(-1)?.type).toBe("throw");
    const own = await connect("board");
    const updated = once<{ text: string }>(own, "task_updated_event");
    own.emit("command_update_task", {
      taskId: "task-a",
      ownerId: null,
      text: "Allowed",
    });
    expect((await updated).text).toBe("Allowed");
  });

  it("refreshes a downgraded role before an admin-only Retro command", async () => {
    const socket = await connect("retro");
    const rooms = app.get(RetroGateway)["retroRooms"];
    const room = present(rooms.get("retro-a"));
    const original = room.maxVotes;
    memberships.set("team-a:user-a", "USER");
    // A following ready event proves that the preceding command has run through the guard.
    const synced = once(socket, "event_room_sync");
    socket.emit("command_change_vote_amount", { votesAmount: 1 });
    socket.emit("command_ready", { readyState: true });
    await synced;
    expect(room.maxVotes).toBe(original);
    expect(room.connectedUsers.get(present(socket.id))?.role).toBe("USER");
  });

  it("revokes all three namespaces while preserving another team on the same transport", async () => {
    // Query parameters belong to the shared Engine.IO transport. Retro uses
    // retro_id (team-a), while Board/Poker use team_id (team-b).
    const retro = await connect("retro", "team-b", false);
    const board = await connect("board", "team-b", false);
    const poker = await connect("poker", "team-b", false);
    expect(retro.io).toBe(poker.io);
    expect(board.io).toBe(poker.io);
    // A second Board session proves every session is revoked, beyond one multiplexed transport.
    const secondBoard = await connect("board");
    const teamPoker = await connect("poker");
    const disconnected = [retro, secondBoard, teamPoker].map((socket) =>
      once(socket, "disconnect"),
    );
    access.revokeUser("team-a", "user-a");
    await Promise.all(disconnected);
    const synced = once<{ users: { selectedCard: string }[] }>(
      poker,
      "event_poker_sync",
    );
    poker.emit("command_select_card", { card: "1" });
    expect((await synced).users[0].selectedCard).toBe("1");
    expect(poker.connected).toBe(true);
  });
  const room = () =>
    present(app.get(RetroGateway)["retroRooms"].get("retro-a"));
  const seedCards = () => {
    room().cards = [
      {
        id: "a",
        text: "A",
        authorId: "user-a",
        columnId: "one",
        parentCardId: null,
      },
      {
        id: "b",
        text: "B",
        authorId: "user-a",
        columnId: "one",
        parentCardId: null,
      },
    ];
  };
  const barrier = async (socket: Socket) => {
    const synced = once(socket, "event_room_sync");
    socket.emit("command_ready", {
      readyState: !room().connectedUsers.get(present(socket.id))?.isReady,
    });
    await synced;
  };

  it("rejects USER stage/timer changes and skipped stages without changing persistent state", async () => {
    seedCards();
    const socket = await connect("retro");
    const before = JSON.stringify(room().getSnapshot());
    memberships.set("team-a:user-a", "USER");
    socket.emit("command_room_state", { roomState: "group" });
    socket.emit("command_timer_change", { timestamp: Date.now() + 60000 });
    await barrier(socket);
    expect(JSON.stringify(room().getSnapshot())).toBe(before);
    memberships.set("team-a:user-a", "ADMIN");
    socket.emit("command_room_state", { roomState: "summary" });
    socket.emit("command_room_state", { roomState: "discuss" });
    await barrier(socket);
    expect(JSON.stringify(room().getSnapshot())).toBe(before);
  });

  it.each([
    "ADMIN",
    "OWNER",
  ] as const)("allows adjacent stages and timer start/clear for %s", async (role) => {
    seedCards();
    memberships.set("team-a:user-a", role);
    const socket = await connect("retro");
    let synced = once<{ roomState: string }>(socket, "event_room_sync");
    socket.emit("command_room_state", { roomState: "group" });
    expect((await synced).roomState).toBe("group");
    const timestamp = Date.now() + 60000;
    let timer = once<{ timerEnds: number | null }>(
      socket,
      "event_timer_change",
    );
    socket.emit("command_timer_change", { timestamp });
    expect((await timer).timerEnds).toBe(timestamp);
    timer = once(socket, "event_timer_change");
    socket.emit("command_timer_change", { timestamp: null });
    expect((await timer).timerEnds).toBeNull();
    synced = once(socket, "event_room_sync");
    socket.emit("command_room_state", { roomState: "reflection" });
    expect((await synced).roomState).toBe("reflection");
  });

  it.each([
    ["command_create_card", null],
    ["command_ready", { readyState: "yes" }],
    ["command_timer_change", { timestamp: -1 }],
    ["command_timer_change", { timestamp: "tomorrow" }],
    ["command_change_vote_amount", { votesAmount: 2.5 }],
    ["command_change_column_name", { columnId: "one", name: {} }],
    ["command_change_discussion_card", { cardId: [] }],
    ["command_creating_task_state", []],
  ])("rejects malformed %s with safe errors and no state change", async (command, payload) => {
    seedCards();
    const socket = await connect("retro");
    const before = JSON.stringify(room().getSnapshot());
    const rejected = once<{ status: string; message: string }>(
      socket,
      "exception",
    );
    socket.emit(command as string, payload);
    expect(await rejected).toEqual({
      status: "error",
      message: "Command rejected",
    });
    expect(JSON.stringify(room().getSnapshot())).toBe(before);
    expect(socket.connected).toBe(true);
    await barrier(socket);
  });

  it("rejects unknown cards/columns and invalid grouping relations without mutation", async () => {
    seedCards();
    const socket = await connect("retro");
    const before = JSON.stringify(room().getSnapshot());
    socket.emit("command_move_card_to_column", {
      cardId: "missing",
      columnId: "one",
    });
    socket.emit("command_move_card_to_column", {
      cardId: "a",
      columnId: "missing",
    });
    socket.emit("command_card_add_to_card", {
      cardId: "a",
      parentCardId: "missing",
    });
    socket.emit("command_card_add_to_card", { cardId: "a", parentCardId: "a" });
    socket.emit("command_change_discussion_card", { cardId: "missing" });
    await barrier(socket);
    expect(JSON.stringify(room().getSnapshot())).toBe(before);
    const grouped = once(socket, "event_room_sync");
    socket.emit("command_card_add_to_card", { cardId: "b", parentCardId: "a" });
    await grouped;
    expect(room().cards.find((card) => card.id === "b")?.parentCardId).toBe(
      "a",
    );
    const moved = once(socket, "event_room_sync");
    socket.emit("command_move_card_to_column", {
      cardId: "a",
      columnId: "two",
    });
    await moved;
    expect(room().cards.every((card) => card.columnId === "two")).toBe(true);
  });

  it("tells who moved a card that it is done, after the new state", async () => {
    seedCards();
    const socket = await connect("retro");
    const order: string[] = [];
    socket.on("event_room_sync", () => order.push("sync"));
    // Before a broadcast the session of everyone in the room is checked.
    jest
      .spyOn(access["access"], "assertSession")
      .mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 30)),
      );
    const send = (payload: object) =>
      socket.timeout(2000).emitWithAck("command_move_card_to_column", payload);

    await send({ cardId: "a", columnId: "one", previousTopicId: "b" });
    order.push("handled");
    expect(order).toEqual(["sync", "handled"]);
    expect(
      room()
        .cards.map(({ id }) => id)
        .slice(0, 2),
    ).toEqual(["b", "a"]);

    // Also when there was nothing to change, so the move can be taken back.
    await send({ cardId: "missing", columnId: "one" });
    expect(order).toEqual(["sync", "handled"]);
  });

  it("tells others who moved which card, but not before the grouping", async () => {
    seedCards();
    memberships.set("team-a:user-b", "USER");
    const other = await connect("retro", "team-a", true, "user-b");
    const mover = await connect("retro");
    const received: RoomSyncEvent[] = [];
    other.on("event_room_sync", (sync) => received.push(sync));
    const send = (command: string, payload: object) =>
      mover.timeout(2000).emitWithAck(command, payload);

    room().roomState = "reflection";
    await send("command_move_card_to_column", { cardId: "a", columnId: "two" });
    await barrier(other);
    expect(received.length).toBeGreaterThan(0);
    expect(received.every((sync) => !("cardMove" in sync))).toBe(true);

    room().roomState = "group";
    received.length = 0;
    await send("command_move_card_to_column", { cardId: "a", columnId: "one" });
    await send("command_card_add_to_card", { cardId: "b", parentCardId: "a" });
    await barrier(other);
    // Once, with the change itself: a later sync is not another move.
    expect(received.map(({ cardMove }) => cardMove)).toEqual([
      { cardId: "a", userId: "user-a" },
      { cardId: "b", userId: "user-a" },
      undefined,
    ]);
  });

  it("copies only trusted card fields and allows clearing a column description", async () => {
    const socket = await connect("retro");
    const created = once(socket, "event_room_sync");
    socket.emit("command_create_card", {
      id: "client-id",
      columnId: "one",
      text: "Card",
      authorId: "other",
      parentCardId: "missing",
      dangerous: true,
    });
    await created;
    expect(room().cards[0]).toEqual({
      id: expect.any(String),
      columnId: "one",
      text: "Card",
      authorId: "user-a",
      parentCardId: null,
    });
    expect(room().cards[0].id).not.toBe("client-id");
    const changed = once(socket, "event_column_description_changed");
    socket.emit("command_change_column_description", {
      columnId: "one",
      description: "",
    });
    await changed;
    expect(room().retroColumns[0].description).toBe("");
  });
  it("preserves clearing an action-point description and updating its owner afterward", async () => {
    const socket = await connect("retro");
    const stored = { ...task, retro_id: "retro-a", parentCardId: null };
    room().tasks = [stored];
    prisma.task.update.mockResolvedValueOnce({ ...stored, description: "" });
    let synced = once(socket, "event_room_sync");
    socket.emit("command_update_action_point", {
      taskId: task.id,
      description: "",
      ownerId: null,
    });
    await synced;
    expect(room().tasks[0].description).toBe("");
    prisma.task.update.mockResolvedValueOnce({
      ...stored,
      description: "",
      owner_id: "user-a",
    });
    synced = once(socket, "event_room_sync");
    socket.emit("command_update_action_point", {
      taskId: task.id,
      description: "",
      ownerId: "user-a",
    });
    await synced;
    expect(room().tasks[0].owner_id).toBe("user-a");
  });
});
