import { ROOM_STATES } from "shared/model/retro/stages";
import type { Socket } from "socket.io";
import { RetroRoom } from "../domain/model/retroRoom.object";
import { createWarmupState } from "../domain/model/warmup.object";
import { ReactionRelay } from "./reaction.relay";
import { RetroGateway } from "./retro.gateway";
import { type CommandContext, reacting } from "./retro-access";
import { SimilarCardsFinder } from "./similar-cards.finder";
import { WarmupRunner } from "./warmup.runner";

jest.mock("../../prisma/prisma.service", () => ({ PrismaService: class {} }));

const client = { id: "socket" } as Socket;
const column = (id: string) => ({
  id,
  name: id,
  description: "",
  teamCardsAmount: 0,
  isWriting: false,
});

type Command = (gateway: RetroGateway) => Promise<void>;
const facilitatorCommands: [string, Command][] = [
  ["stage", (it) => it.handleRoomState(client, { roomState: "group" })],
  ["timer", (it) => it.handleChangeTimer(client, { timestamp: 1 })],
  ["votes", (it) => it.handleChangeVoteAmount(client, { votesAmount: 9 })],
  [
    "slot machine",
    (it) => it.handleChangeSlotMachineVisibility(client, { isVisible: true }),
  ],
  [
    "column name",
    (it) =>
      it.handleChangeColumnName(client, { columnId: "one", name: "changed" }),
  ],
  [
    "column description",
    (it) =>
      it.handleChangeColumnDescription(client, {
        columnId: "one",
        description: "changed",
      }),
  ],
  [
    "column order",
    (it) =>
      it.handleReorderColumns(client, {
        fromColumnId: "one",
        toColumnId: "two",
      }),
  ],
  ["end", (it) => it.handleCloseRoom(client)],
];
const warmupCommands: [string, Command][] = [
  ["draw", (it) => it.handleStartWarmupDraw(client, {})],
  ["start", (it) => it.handleStartWarmupGame(client, {})],
];

it("lets the team react only in the stages in which it talks", () => {
  const canReact = ROOM_STATES.filter((roomState) =>
    reacting({ room: { roomState } } as CommandContext),
  );
  expect(canReact).toEqual(["group", "discuss"]);
});

describe("access to retro commands", () => {
  const setup = (role: "USER" | "ADMIN" | "OWNER", isWarmup: boolean) => {
    const persistence = {
      persist: jest.fn().mockResolvedValue(undefined),
      finish: jest.fn().mockResolvedValue(undefined),
    };
    const gateway = new RetroGateway(
      {} as never,
      {} as never,
      persistence as never,
      { flushBroadcasts: jest.fn() } as never,
      new WarmupRunner(),
      new ReactionRelay(),
      new SimilarCardsFinder(),
    );
    gateway.server = {
      to: () => ({ emit: jest.fn(), disconnectSockets: jest.fn() }),
    } as never;

    const room = new RetroRoom(
      "retro",
      "team",
      [column("one"), column("two")],
      isWarmup ? createWarmupState("pump") : null,
    );
    room.cards = [
      {
        id: "card",
        text: "Card",
        authorId: "user",
        columnId: "one",
        parentCardId: null,
      },
    ];
    room.connectedUsers.set(client.id, {
      userId: "user",
      avatar_link: "",
      role,
      isReady: false,
      isCreatingTask: false,
      writingInColumns: new Set(),
    });
    gateway["retroRooms"].set(room.id, room);
    gateway["users"].set(client.id, {
      roomId: room.id,
      teamId: room.teamId,
      user: { id: "user" } as never,
    });
    const countSaves = () =>
      persistence.persist.mock.calls.length +
      persistence.finish.mock.calls.length;
    return { gateway, countSaves, state: () => JSON.stringify(room) };
  };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  describe.each([
    ["during the retro", false, facilitatorCommands],
    ["during the warmup", true, warmupCommands],
  ] as const)("%s", (_, isWarmup, commands) => {
    it.each(commands)("keeps %s from a member", async (_name, command) => {
      const { gateway, countSaves, state } = setup("USER", isWarmup);
      const before = state();

      await command(gateway);

      expect(state()).toBe(before);
      expect(countSaves()).toBe(0);
    });

    it.each(commands)("allows %s to the facilitators", async (_, command) => {
      for (const role of ["ADMIN", "OWNER"] as const) {
        const { gateway, countSaves } = setup(role, isWarmup);
        await command(gateway);
        expect(countSaves()).toBe(1);
      }
    });
  });
});
