import { DEFAULT_POKER_DECKS } from "shared/model/poker/poker.types";
import { describe, expect, it } from "vitest";
import { getPokerDeckKind } from "./events";

describe("getPokerDeckKind", () => {
  it("names every default deck", () => {
    for (const { id } of DEFAULT_POKER_DECKS) {
      expect(getPokerDeckKind(id)).toBe(id);
    }
  });

  it("does not reveal the id of a deck made by a team", () => {
    expect(getPokerDeckKind("0d7c5f0e-5b57-4a7e-9a55-0d6f3f3a7f11")).toBe(
      "custom",
    );
  });
});
