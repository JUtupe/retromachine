import type { Card } from "shared/model/retro/retroRoom.interface";
import { present } from "../../../test/helpers";
import { readSavedRoom, toRetroArchive } from "./retro-archive";

const column = (id: string) => ({
  id,
  name: `Column ${id}`,
  description: "",
  teamCardsAmount: 0,
  isWriting: false,
});
const card = (
  id: string,
  columnId: string,
  parentCardId: string | null = null,
): Card => ({
  id,
  text: `Text ${id}`,
  authorId: "ola",
  columnId,
  parentCardId,
});
const people = [{ id: "ola", nick: "Ola", avatar_link: "ola.png" }];

const archiveOf = (roomState: object) => {
  const archive = toRetroArchive(present(readSavedRoom(roomState)), people);
  if (archive.source !== "snapshot") throw new Error("Expected a snapshot");
  return archive;
};
const topicIds = (roomState: object) =>
  archiveOf(roomState).columns.map((item) => [
    item.name,
    item.topics.map((topic) => topic.cards.map((it) => it.id)),
  ]);

describe("toRetroArchive", () => {
  it("puts topics with their authors and votes in their columns", () => {
    const { columns } = archiveOf({
      retroColumns: [column("good"), column("bad")],
      cards: [card("a", "good"), card("b", "good", "a"), card("c", "bad")],
      votes: [
        { parentCardId: "a", voterId: "ola" },
        { parentCardId: "b", voterId: "jan" },
      ],
    });

    expect(columns).toEqual([
      {
        id: "good",
        name: "Column good",
        description: "",
        topics: [
          {
            id: "a",
            votes: 2,
            cards: [
              { id: "a", text: "Text a", author: people[0] },
              { id: "b", text: "Text b", author: people[0] },
            ],
          },
        ],
      },
      {
        id: "bad",
        name: "Column bad",
        description: "",
        topics: [
          {
            id: "c",
            votes: 0,
            cards: [{ id: "c", text: "Text c", author: people[0] }],
          },
        ],
      },
    ]);
  });

  it("drops no card when its parent or column is missing", () => {
    expect(
      topicIds({
        retroColumns: [column("good")],
        cards: [
          card("orphan", "good", "deleted"),
          card("nested", "good", "orphan"),
          card("self", "good", "self"),
          card("stray", "deleted-column"),
        ],
      }),
    ).toEqual([
      ["Column good", [["orphan"], ["nested"], ["self"]]],
      [null, [["stray"]]],
    ]);
  });

  it("does not expose voters or anything else from the live room", () => {
    const archive = JSON.stringify(
      archiveOf({
        retroColumns: [column("good")],
        cards: [card("a", "good")],
        votes: [{ parentCardId: "a", voterId: "secret-voter" }],
        tasks: [
          { id: "t", description: "Task", owner_id: null, team_id: "secret" },
        ],
        userIdsQueue: ["secret-queue"],
        warmup: { sharedRoomUrl: "secret-url" },
        people: [{ id: "ola", nick: "Ola", email: "secret-email" }],
      }),
    );

    expect(archive).not.toContain("secret");
    expect(archive).not.toContain("voterId");
  });
});

describe("readSavedRoom", () => {
  it.each([
    [null],
    ["text"],
    [{}],
    [{ cards: "nope" }],
  ])("finds no saved room in %j", (roomState) => {
    expect(readSavedRoom(roomState)).toBeNull();
  });
});
