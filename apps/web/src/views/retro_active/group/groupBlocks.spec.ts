import type { Card } from "shared/model/retro/retroRoom.interface";
import { expect, test } from "vitest";
import { getGroupBlocks } from "./groupBlocks";

const card = (id: string, parentCardId: string | null = null): Card => ({
  id,
  text: id,
  authorId: "author",
  columnId: "column",
  parentCardId,
});

test("puts suggested cards in the place of the first one", () => {
  const cards = [card("a"), card("b"), card("c", "b"), card("d"), card("e")];
  const blocks = getGroupBlocks(cards, [{ id: "s", cardIds: ["a", "d"] }]);

  expect(
    blocks.map(({ id, cards, suggestion }) => [
      id,
      cards.map((it) => it.id).join(""),
      suggestion !== null,
    ]),
  ).toEqual([
    ["s", "ad", true],
    ["b", "bc", false],
    ["e", "e", false],
  ]);
});
