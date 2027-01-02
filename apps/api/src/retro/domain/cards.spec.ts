import { addCardToCard, moveCardToColumn } from "shared/model/retro/cards";
import type { MoveCardToColumnCommand } from "shared/model/retro/retro.commands";
import type { Card } from "shared/model/retro/retroRoom.interface";
import { getTopics } from "shared/model/retro/topics";

const card = (
  id: string,
  columnId = "one",
  parentCardId: string | null = null,
): Card => ({ id, text: id, authorId: "author", columnId, parentCardId });

/** What a column shows: topics in order, with their cards. */
const show = (cards: Card[] | null, columnId = "one") =>
  getTopics(cards ?? [])
    .filter((topic) => topic.cards[0].columnId === columnId)
    .map((topic) => topic.cards.map(({ id }) => id).join("+"));

const cards = [
  card("a"),
  card("x", "two"),
  card("b"),
  card("b1", "one", "b"),
  card("y", "two"),
  card("c"),
];
const move = (command: Partial<MoveCardToColumnCommand>) =>
  moveCardToColumn(cards, { cardId: "a", columnId: "one", ...command });

describe("moveCardToColumn", () => {
  it.each([
    ["between two topics", "b", "c", ["b+b1", "a", "c"]],
    ["to the end", "c", null, ["b+b1", "c", "a"]],
    ["to the end without a place", undefined, undefined, ["b+b1", "c", "a"]],
  ])("moves a card %s", (_case, previousTopicId, nextTopicId, expected) => {
    expect(show(move({ previousTopicId, nextTopicId }))).toEqual(expected);
  });

  it("moves a card to the top", () => {
    const moved = move({
      cardId: "c",
      previousTopicId: null,
      nextTopicId: "a",
    });
    expect(show(moved)).toEqual(["c", "a", "b+b1"]);
  });

  it("moves a whole topic between the cards of another column", () => {
    const moved = move({
      cardId: "b",
      columnId: "two",
      previousTopicId: "x",
      nextTopicId: "y",
    });
    expect(show(moved)).toEqual(["a", "c"]);
    expect(show(moved, "two")).toEqual(["x", "b+b1", "y"]);
  });

  it("takes a card out of its topic, also right next to it", () => {
    const place = { cardId: "b1", previousTopicId: "a", nextTopicId: "b" };
    expect(show(move(place))).toEqual(["a", "b1", "b", "c"]);
  });

  it.each([
    ["was deleted", "deleted"],
    ["is now in another column", "x"],
    ["is now in another topic", "b1"],
  ])("counts the other neighbour when one %s", (_case, gone) => {
    expect(show(move({ previousTopicId: gone, nextTopicId: "c" }))).toEqual([
      "b+b1",
      "a",
      "c",
    ]);
  });

  it("gives the same when it is done again", () => {
    const command = {
      cardId: "a",
      columnId: "one",
      previousTopicId: "b",
      nextTopicId: "c",
    };
    const once = moveCardToColumn(cards, command);
    expect(moveCardToColumn(once ?? [], command)).toEqual(once);
  });

  it("does not change the given cards", () => {
    const before = structuredClone(cards);
    move({ cardId: "b", columnId: "two" });
    addCardToCard(cards, { cardId: "b", parentCardId: "x" });
    expect(cards).toEqual(before);
  });
});

describe("addCardToCard", () => {
  it("joins two topics in the place of the one they are put into", () => {
    const joined = addCardToCard(cards, { cardId: "b", parentCardId: "x" });
    expect(show(joined)).toEqual(["a", "c"]);
    expect(show(joined, "two")).toEqual(["x+b+b1", "y"]);
  });

  it("does nothing the second time", () => {
    const command = { cardId: "a", parentCardId: "c" };
    const joined = addCardToCard(cards, command);
    expect(addCardToCard(joined ?? [], command)).toBeNull();
  });
});
