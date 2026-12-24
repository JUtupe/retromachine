import { getNextStage, getPreviousStage } from "shared/model/retro/stages";
import { getTopics, rankTopics } from "shared/model/retro/topics";

const card = (id: string, parentCardId: string | null = null) => ({
  id,
  parentCardId,
});
const vote = (parentCardId: string) => ({ parentCardId, voterId: "ola" });

describe("getTopics", () => {
  it("puts the leading card first and counts votes for every card", () => {
    const votes = [vote("b"), vote("a"), vote("c"), vote("deleted")];

    expect(
      getTopics([card("b", "a"), card("a"), card("c")], votes).map((topic) => [
        topic.id,
        topic.cards.map((it) => it.id),
        topic.votes.length,
      ]),
    ).toEqual([
      ["a", ["a", "b"], 2],
      ["c", ["c"], 1],
    ]);
  });

  it("keeps a card whose parent is gone as its own topic", () => {
    const topics = getTopics([card("orphan", "deleted"), card("self", "self")]);

    expect(topics.map((topic) => topic.id)).toEqual(["orphan", "self"]);
  });
});

describe("rankTopics", () => {
  it("starts with the most voted topic and keeps the order of ties", () => {
    const topics = getTopics(
      [card("first"), card("second"), card("top")],
      [vote("top")],
    );

    expect(rankTopics(topics).map((topic) => topic.id)).toEqual([
      "top",
      "first",
      "second",
    ]);
    expect(topics[0].id).toBe("first");
  });
});

describe("stage order", () => {
  it("goes from the warmup to the discussion and back", () => {
    expect(getNextStage("warmup")).toBe("reflection");
    expect(getNextStage("discuss")).toBeNull();
    expect(getPreviousStage("discuss", false)).toBe("vote");
  });

  it("goes back to the warmup only when the retro has one", () => {
    expect(getPreviousStage("reflection", true)).toBe("warmup");
    expect(getPreviousStage("reflection", false)).toBeNull();
    expect(getPreviousStage("warmup", true)).toBeNull();
  });
});
