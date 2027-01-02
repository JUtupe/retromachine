import type { Card } from "shared/model/retro/retroRoom.interface";
import { RetroRoom } from "./retroRoom.object";

const column = (id: string) => ({
  id,
  name: id,
  description: "",
  teamCardsAmount: 0,
  isWriting: false,
});
const card = (id: string, columnId = "one"): Card => ({
  id,
  text: id,
  authorId: "author",
  columnId,
  parentCardId: null,
});

describe("suggested groups", () => {
  let room: RetroRoom;
  const suggested = () => room.suggestions.map(({ cardIds }) => cardIds);
  const parents = () =>
    Object.fromEntries(room.cards.map((it) => [it.id, it.parentCardId]));

  beforeEach(() => {
    room = new RetroRoom("retro", "team", [column("one"), column("two")]);
    room.roomState = "group";
    room.cards = [..."abcdef"].map((id) => card(id));
    room.cards.push(card("other", "two"));
    room.suggestGroups([
      ["d", "a", "c"],
      ["b", "e"],
    ]);
  });

  it("keeps the order of the board and does not join anything", () => {
    expect(suggested()).toEqual([
      ["a", "c", "d"],
      ["b", "e"],
    ]);
    expect(Object.values(parents()).every((id) => id === null)).toBe(true);
  });

  it("skips cards that changed while they were compared", () => {
    room.addCardToCard("f", "a");
    room.moveCardToColumn("e", "two");
    room.suggestGroups([
      ["a", "c", "d"],
      ["b", "e"],
      ["f", "gone"],
    ]);
    expect(suggested()).toEqual([["c", "d"]]);
  });

  it("joins an accepted group under its first card", () => {
    expect(room.acceptSuggestion(room.suggestions[0].id)).toBe(true);
    expect(parents()).toMatchObject({ a: null, c: "a", d: "a", b: null });
    expect(suggested()).toEqual([["b", "e"]]);
  });

  it("only forgets a rejected group", () => {
    const cards = structuredClone(room.cards);
    expect(room.rejectSuggestion(room.suggestions[1].id)).toBe(true);
    expect(room.rejectSuggestion("missing")).toBe(false);
    expect(room.cards).toEqual(cards);
    expect(suggested()).toEqual([["a", "c", "d"]]);
  });

  it("lets a card out when it is dropped on its own column", () => {
    room.moveCardToColumn("a", "one");
    expect(suggested()).toEqual([
      ["c", "d"],
      ["b", "e"],
    ]);
    expect(room.cards.at(-1)?.id).toBe("a");
  });

  it("forgets a group when one card is left", () => {
    room.moveCardToColumn("b", "one");
    expect(suggested()).toEqual([["a", "c", "d"]]);
  });

  it("lets go of cards that got a topic in another way", () => {
    room.addCardToCard("f", "a");
    room.addCardToCard("b", "f");
    expect(suggested()).toEqual([["c", "d"]]);
  });

  it("takes in a card from another column, suggestion or topic", () => {
    const [{ id }] = room.suggestions;
    room.addCardToCard("f", "other");

    for (const cardId of ["b", "other"]) {
      expect(room.addCardToSuggestion(id, cardId)).toBe(true);
    }
    expect(suggested()).toEqual([["a", "c", "d", "b", "other"]]);
    expect(room.cards.find((it) => it.id === "other")).toMatchObject({
      parentCardId: null,
      columnId: "one",
    });
  });

  it("does not take in a whole topic or the same card twice", () => {
    const [{ id }] = room.suggestions;
    room.addCardToCard("f", "other");
    expect(room.addCardToSuggestion(id, "f")).toBe(false);
    expect(room.addCardToSuggestion(id, "a")).toBe(false);
    expect(room.addCardToSuggestion(id, "missing")).toBe(false);
    expect(room.addCardToSuggestion("missing", "b")).toBe(false);
  });

  it("lets go of the cards of a removed person", () => {
    room.cards[1].authorId = "removed";
    room.onTeamUserRemoved("removed");
    expect(suggested()).toEqual([["a", "c", "d"]]);
  });

  it("disappears with the end of the grouping", () => {
    room.changeState("vote");
    expect(suggested()).toEqual([]);
  });

  it("survives a restart, also from a version without suggestions", () => {
    const snapshot = structuredClone(room.getSnapshot());
    expect(RetroRoom.restore("retro", "team", snapshot).suggestions).toEqual(
      room.suggestions,
    );
    delete snapshot.suggestions;
    expect(RetroRoom.restore("retro", "team", snapshot).suggestions).toEqual(
      [],
    );
  });
});
