import { describe, expect, it } from "vitest";
import { findDropSlot } from "./dropSlot";

const cards = [
  { id: "a", top: 0, bottom: 100 },
  { id: "b", top: 108, bottom: 208 },
  { id: "c", top: 216, bottom: 316 },
];

describe("findDropSlot", () => {
  it.each([
    ["above everything", -50, null, "a", -4],
    ["on the upper half of a card", 120, "a", "b", 104],
    ["on the lower half of a card", 200, "b", "c", 212],
    ["in a gap", 212, "b", "c", 212],
    ["far below the last card", 900, "c", null, 320],
  ])("finds the place %s", (_name, y, previousCardId, nextCardId, lineY) => {
    expect(findDropSlot(cards, "other", y)).toEqual({
      previousCardId,
      nextCardId,
      lineY,
    });
  });

  it.each([60, 104, 158, 212, 260])("leaves a card where it is at %i", (y) => {
    expect(findDropSlot(cards, "b", y)).toBeNull();
  });

  it("does not take the dragged card for a neighbour", () => {
    expect(findDropSlot(cards, "b", 300)).toMatchObject({
      previousCardId: "c",
      nextCardId: null,
    });
    expect(findDropSlot(cards, "a", 200)).toMatchObject({
      previousCardId: "b",
      nextCardId: "c",
    });
  });

  it("has no line to draw in an empty column", () => {
    expect(findDropSlot([], "other", 50)).toEqual({
      previousCardId: null,
      nextCardId: null,
      lineY: null,
    });
  });
});
