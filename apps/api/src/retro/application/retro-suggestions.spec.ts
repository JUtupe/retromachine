import type { RoomSyncEvent } from "shared/model/retro/retro.events";
import type { Card } from "shared/model/retro/retroRoom.interface";
import type { Socket } from "socket.io";
import { RetroRoom } from "../domain/model/retroRoom.object";
import { ReactionRelay } from "./reaction.relay";
import { RetroGateway } from "./retro.gateway";
import { SimilarCardsFinder } from "./similar-cards.finder";
import { WarmupRunner } from "./warmup.runner";

jest.mock("../../prisma/prisma.service", () => ({ PrismaService: class {} }));

const card = (id: string, text: string, columnId = "bad"): Card => ({
  id,
  text,
  authorId: "user",
  columnId,
  parentCardId: null,
});
const cards = [
  card("review", "Długie code review"),
  card("coffee", "Nowy ekspres do kawy"),
  card("slow", "Za długie code review"),
  card("good", "Szybkie i długie code review", "good"),
  card("plus", "+1"),
  card("one", "+1"),
];

describe("SimilarCardsFinder without the model", () => {
  it("finds similar cards of one column and skips those without content", async () => {
    await expect(new SimilarCardsFinder().find(cards)).resolves.toEqual([
      ["review", "slow"],
    ]);
  });

  it("finds nothing in one card", async () => {
    await expect(new SimilarCardsFinder().find([cards[0]])).resolves.toEqual(
      [],
    );
  });
});

describe("suggesting groups in a retro", () => {
  let gateway: RetroGateway;
  let room: RetroRoom;
  let finder: SimilarCardsFinder;
  let roomSyncs: RoomSyncEvent[];
  let client: Socket;

  beforeEach(() => {
    finder = new SimilarCardsFinder();
    gateway = new RetroGateway(
      {} as never,
      {} as never,
      { persist: jest.fn().mockResolvedValue(undefined) } as never,
      {} as never,
      new WarmupRunner(),
      new ReactionRelay(),
      finder,
    );
    roomSyncs = [];
    gateway.server = {
      to: () => ({
        emit: (_: string, sync: RoomSyncEvent) => roomSyncs.push(sync),
      }),
    } as never;
    client = { id: "socket", emit: jest.fn() } as never;

    room = new RetroRoom(
      "retro",
      "team",
      ["bad", "good"].map((id) => ({
        id,
        name: id,
        description: "",
        teamCardsAmount: 0,
        isWriting: false,
      })),
    );
    room.roomState = "group";
    room.cards = structuredClone(cards);
    gateway["retroRooms"].set(room.id, room);
    join("ADMIN");
  });

  const join = (role: "ADMIN" | "USER") => {
    gateway["users"].set(client.id, {
      roomId: room.id,
      teamId: room.teamId,
      user: { id: "user" } as never,
    });
    room.connectedUsers.set(client.id, {
      userId: "user",
      avatar_link: "",
      role,
      isReady: false,
      isCreatingTask: false,
      writingInColumns: new Set(),
    });
  };

  it("tells everyone about the search and then about its result", async () => {
    await gateway.handleSuggestGroups(client, {});

    expect(roomSyncs.map((sync) => sync.isSuggesting)).toEqual([true, false]);
    expect(roomSyncs[1].suggestions).toEqual([
      { id: expect.any(String), cardIds: ["review", "slow"] },
    ]);
    expect(client.emit).not.toHaveBeenCalled();
  });

  it("tells the facilitator when nothing is similar", async () => {
    room.cards = [cards[0], cards[1]];
    await gateway.handleSuggestGroups(client, {});
    expect(client.emit).toHaveBeenCalledWith("event_no_suggestions");
    expect(room.isSuggesting).toBe(false);
  });

  it("is only for the facilitator, while the cards are grouped", async () => {
    join("USER");
    await gateway.handleSuggestGroups(client, {});
    join("ADMIN");
    room.roomState = "vote";
    await gateway.handleSuggestGroups(client, {});
    expect(roomSyncs).toEqual([]);
  });

  it("lets everyone decide about a suggestion", async () => {
    await gateway.handleSuggestGroups(client, {});
    join("USER");
    await gateway.handleAcceptSuggestion(client, {
      suggestionId: room.suggestions[0].id,
    });
    expect(roomSyncs.at(-1)?.suggestions).toEqual([]);
    expect(room.cards.find(({ id }) => id === "slow")?.parentCardId).toBe(
      "review",
    );
  });

  it("lets only the facilitator take the suggestions back", async () => {
    await gateway.handleSuggestGroups(client, {});
    join("USER");
    await gateway.handleClearSuggestions(client, {});
    expect(room.suggestions).toHaveLength(1);
    join("ADMIN");
    await gateway.handleClearSuggestions(client, {});
    expect(roomSyncs.at(-1)?.suggestions).toEqual([]);
  });

  it("drops a result that comes after the grouping or the retro", async () => {
    let finish: (groups: string[][]) => void = () => {};
    jest.spyOn(finder, "find").mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );

    const late = gateway.handleSuggestGroups(client, {});
    await new Promise(setImmediate);
    room.changeState("vote");
    finish([["review", "slow"]]);
    await late;
    expect(room.suggestions).toEqual([]);

    room.changeState("group");
    roomSyncs = [];
    const closed = gateway.handleSuggestGroups(client, {});
    await new Promise(setImmediate);
    gateway["retroRooms"].delete(room.id);
    finish([["review", "slow"]]);
    await closed;
    expect(roomSyncs).toHaveLength(1);
  });

  it("does not start a second search next to the first one", async () => {
    const find = jest.spyOn(finder, "find");
    await Promise.all([
      gateway.handleSuggestGroups(client, {}),
      gateway.handleSuggestGroups(client, {}),
    ]);
    expect(find).toHaveBeenCalledTimes(1);
  });
});
