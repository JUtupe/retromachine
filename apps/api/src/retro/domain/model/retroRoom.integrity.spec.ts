import type { User as DBUser } from "generated/prisma/client";
import type { Card, RetroColumn } from "shared/model/retro/retroRoom.interface";
import { present } from "../../../../test/helpers";
import { RetroRoom } from "./retroRoom.object";

const columns: RetroColumn[] = [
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
];
const card = (
  id: string,
  columnId = "one",
  parentCardId: string | null = null,
): Card => ({
  id,
  text: id,
  authorId: "author",
  columnId,
  parentCardId,
});
const roomWith = (...cards: Card[]) => {
  const room = new RetroRoom("retro", "team", structuredClone(columns));
  room.cards = cards;
  return room;
};

describe("RetroRoom domain integrity", () => {
  test("a lower vote limit takes back the latest votes of each user", () => {
    const room = roomWith(card("a"), card("b"), card("c"));
    for (const id of ["a", "b", "c"]) room.addVote("first", id);
    room.addVote("second", "c");

    room.setVoteAmount(2);

    const votedBy = (userId: string) =>
      room.votes
        .filter(({ voterId }) => voterId === userId)
        .map(({ parentCardId }) => parentCardId)
        .sort();
    expect(votedBy("first")).toEqual(["a", "b"]);
    expect(votedBy("second")).toEqual(["c"]);
  });

  test("unknown card and column IDs leave the snapshot unchanged", () => {
    const room = roomWith(card("a"), card("b"));
    const before = structuredClone(room.getSnapshot());

    expect(room.moveCardToColumn({ cardId: "missing", columnId: "two" })).toBe(
      false,
    );
    expect(
      room.moveCardToColumn({ cardId: "a", columnId: "missing-column" }),
    ).toBe(false);
    expect(room.getSnapshot()).toEqual(before);
  });

  test.each([
    ["missing parent", "missing", "child"],
    ["missing child", "parent", "missing"],
    ["self grouping", "parent", "parent"],
    ["same group", "parent", "child"],
    ["nested group", "child", "other"],
  ])("rejects %s without changing state", (_case, parentId, childId) => {
    const room = roomWith(
      card("parent"),
      card("child", "one", "parent"),
      card("other"),
    );
    const before = structuredClone(room.getSnapshot());

    expect(room.addCardToCard(parentId, childId)).toBe(false);
    expect(room.getSnapshot()).toEqual(before);
  });

  test("moves a group under another root and ungroups it into a column", () => {
    const room = roomWith(
      card("parent"),
      card("child", "one", "parent"),
      card("destination", "two"),
    );

    expect(room.addCardToCard("destination", "parent")).toBe(true);
    expect(room.cards).toEqual([
      card("parent", "two", "destination"),
      card("destination", "two"),
      card("child", "two", "destination"),
    ]);

    expect(room.moveCardToColumn({ cardId: "child", columnId: "one" })).toBe(
      true,
    );
    expect(room.cards).toEqual([
      card("parent", "two", "destination"),
      card("destination", "two"),
      card("child", "one"),
    ]);
  });

  test("rejects grouping when the destination has an invalid column", () => {
    const room = roomWith(card("parent", "missing-column"), card("child"));
    const before = structuredClone(room.getSnapshot());

    expect(room.addCardToCard("parent", "child")).toBe(false);
    expect(room.getSnapshot()).toEqual(before);
  });

  test("only existing root cards can become the discussion card", () => {
    const room = roomWith(card("parent"), card("child", "one", "parent"));
    room.discussionCardId = "parent";
    const before = structuredClone(room.getSnapshot());

    expect(room.changeDiscussionCard("missing")).toBe(false);
    expect(room.changeDiscussionCard("child")).toBe(false);
    expect(room.changeDiscussionCard("parent")).toBe(false);
    expect(room.getSnapshot()).toEqual(before);
  });

  test("keeps the action points of a removed member, without an owner", () => {
    const room = roomWith();
    const task = (id: string, owner_id: string) =>
      ({ id, description: id, owner_id }) as (typeof room.tasks)[number];
    room.tasks = [task("theirs", "removed"), task("other", "member")];

    room.onTeamUserRemoved("removed");

    expect(room.tasks).toEqual([
      { id: "theirs", description: "theirs", owner_id: null },
      { id: "other", description: "other", owner_id: "member" },
    ]);
  });

  describe("a user with a few connections", () => {
    const ann = { id: "ann", avatar_link: "" } as DBUser;
    const roomWithTwoTabs = () => {
      const room = roomWith();
      room.addUser("tab-1", ann, "USER");
      room.addUser("tab-2", ann, "USER");
      return room;
    };

    test("is in the room once, with the same state in every tab", () => {
      const room = roomWithTwoTabs();
      present(room.connectedUsers.get("tab-1")).isReady = true;

      const sync = room.getRoomSyncData();

      expect(sync.users).toEqual([
        expect.objectContaining({ userId: "ann", isReady: true }),
      ]);
      expect(sync.usersReady).toBe(1);
      expect(room.connectedUsers.get("tab-2")?.isReady).toBe(true);
    });

    test("stays until the last connection closes", () => {
      const room = roomWithTwoTabs();

      room.removeUser("tab-1");
      expect([...room.connectedUsers.keys()]).toEqual(["tab-2"]);

      room.removeUser("tab-1");
      expect(room.getUsers()).toHaveLength(1);

      room.removeUser("tab-2");
      expect(room.getUsers()).toEqual([]);
    });

    test("does not keep writing after the tab they wrote in is gone", () => {
      const room = roomWithTwoTabs();
      const user = present(room.connectedUsers.get("tab-1"));
      user.writingInColumns.add("one");
      user.isCreatingTask = true;

      room.removeUser("tab-1");

      const sync = room.getRoomSyncData();
      expect(sync.retroColumns[0].isWriting).toBe(false);
      expect(sync.users[0].isCreatingTask).toBe(false);
    });
  });

  describe("removing a card from a topic", () => {
    const vote = (parentCardId: string) => ({ parentCardId, voterId: "ann" });
    const roomWithTopic = () => {
      const room = roomWith(
        card("leader"),
        card("second", "one", "leader"),
        card("third", "one", "leader"),
        card("other"),
      );
      room.votes = [vote("leader"), vote("third"), vote("other")];
      room.tasks = [
        { id: "task", parentCardId: "leader" } as (typeof room.tasks)[number],
      ];
      room.discussionCardId = "leader";
      return room;
    };

    test("hands the topic over to the next card when the leading one goes", () => {
      const room = roomWithTopic();

      expect(room.deleteCard("leader", "author")).toBe(true);

      expect(room.cards).toEqual([
        card("second"),
        card("third", "one", "second"),
        card("other"),
      ]);
      expect(room.votes).toEqual([
        vote("second"),
        vote("third"),
        vote("other"),
      ]);
      expect(room.tasks[0].parentCardId).toBe("second");
      expect(room.discussionCardId).toBe("second");
    });

    test("keeps the votes of a grouped card in its topic", () => {
      const room = roomWithTopic();

      expect(room.deleteCard("third", "author")).toBe(true);

      expect(room.cards).toEqual([
        card("leader"),
        card("second", "one", "leader"),
        card("other"),
      ]);
      expect(room.votes).toEqual([
        vote("leader"),
        vote("leader"),
        vote("other"),
      ]);
    });

    test("gives back the votes when the whole topic is gone", () => {
      const room = roomWithTopic();

      expect(room.deleteCard("other", "author")).toBe(true);

      expect(room.votes).toEqual([vote("leader"), vote("third")]);
    });

    test("is only for the author", () => {
      const room = roomWithTopic();
      const { cards, votes } = structuredClone(room);

      expect(room.deleteCard("leader", "somebody-else")).toBe(false);
      expect(room.deleteCard("missing", "author")).toBe(false);
      expect(room).toMatchObject({ cards, votes });
    });

    test("keeps what others wrote when the author leaves the team", () => {
      const room = roomWith(
        card("leader"),
        card("second", "one", "leader"),
        { ...card("third", "one", "leader"), authorId: "ann" },
        { ...card("fourth", "one", "leader"), authorId: "ann" },
      );

      room.onTeamUserRemoved("author");

      expect(room.cards).toEqual([
        { ...card("third"), authorId: "ann" },
        { ...card("fourth", "one", "third"), authorId: "ann" },
      ]);
    });
  });

  test("takes back only the voter's own vote and only from the given topic", () => {
    const room = roomWith(
      card("leader"),
      card("grouped", "one", "leader"),
      card("other"),
    );
    const votes = [
      { parentCardId: "other", voterId: "ann" },
      { parentCardId: "leader", voterId: "bob" },
    ];
    room.votes = [...votes, { parentCardId: "grouped", voterId: "ann" }];

    expect(room.removeVote("ann", "leader")).toBe(true);
    expect(room.votes).toEqual(votes);
    expect(room.removeVote("ann", "leader")).toBe(false);
    expect(room.removeVote("ann", "missing")).toBe(false);
    expect(room.votes).toEqual(votes);
  });

  test("initializes discussion safely when there are no cards", () => {
    const room = roomWith();

    expect(() => room.changeState("discuss")).not.toThrow();
    expect(room.discussionCardId).toBeNull();
  });
});
