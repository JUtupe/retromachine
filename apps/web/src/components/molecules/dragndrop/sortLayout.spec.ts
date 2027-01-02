import { describe, expect, it } from "vitest";
import {
  type CardBox,
  type DraggedCard,
  findGapIndex,
  getNeighbours,
  getSortLayout,
} from "./sortLayout";

// 100 high with 8 between them, so a card of this height shifts others by 108.
const cards: CardBox[] = ["a", "b", "c"].map((id, index) => ({
  id,
  top: index * 108,
  bottom: index * 108 + 100,
  section: 0,
}));
const card = (id: string, section = 0): DraggedCard => ({
  id,
  height: 100,
  section,
});

const getShifts = (dragged: DraggedCard, gapIndex: number | null) =>
  Object.fromEntries(getSortLayout(cards, dragged, gapIndex, 0).shifts);

describe("findGapIndex", () => {
  it.each([
    ["above everything", -50, 0],
    ["on the upper half of a card", 157, 1],
    ["on the lower half of a card", 159, 2],
    ["far below the last card", 900, 3],
  ])("finds the gap for a card from another column %s", (_name, y, index) => {
    expect(findGapIndex(cards, card("new"), y, null)).toBe(index);
  });

  it("moves the gap when the pointer passes the middle of a card next to it", () => {
    // `b` is dragged, so `a` has its middle at 50 and `c` at 266.
    expect(findGapIndex(cards, card("b"), 51, 1)).toBe(1);
    expect(findGapIndex(cards, card("b"), 49, 1)).toBe(0);
    expect(findGapIndex(cards, card("b"), 265, 1)).toBe(1);
    expect(findGapIndex(cards, card("b"), 267, 1)).toBe(2);
  });

  it("gives the same gap again while the pointer stays", () => {
    for (const id of ["a", "b", "c", "new"]) {
      for (const start of [null, 0, 1, 2]) {
        for (let y = -20; y < 500; y++) {
          const index = findGapIndex(cards, card(id), y, start);
          expect(findGapIndex(cards, card(id), y, index)).toBe(index);
        }
      }
    }
  });

  it("keeps a card in its section", () => {
    const sections = cards.map((box) => ({
      ...box,
      section: box.id === "a" ? 0 : 1,
    }));
    expect(findGapIndex(sections, card("new", 0), 900, null)).toBe(1);
    expect(findGapIndex(sections, card("new", 1), -50, null)).toBe(1);
    expect(getNeighbours(sections, card("new", 0), 1)).toEqual({
      previousCardId: "a",
      nextCardId: null,
    });
    expect(getNeighbours(sections, card("new", 1), 1)).toEqual({
      previousCardId: null,
      nextCardId: "b",
    });
  });
});

describe("getNeighbours", () => {
  it("does not count the dragged card", () => {
    expect(getNeighbours(cards, card("a"), 1)).toEqual({
      previousCardId: "b",
      nextCardId: "c",
    });
    expect(getNeighbours(cards, card("b"), 2)).toEqual({
      previousCardId: "c",
      nextCardId: null,
    });
  });

  it("has none when the card stays where it was", () => {
    expect(getNeighbours(cards, card("b"), 1)).toBeNull();
  });

  it("has nobody to name in an empty column", () => {
    expect(getNeighbours([], card("new"), 0)).toEqual({
      previousCardId: null,
      nextCardId: null,
    });
  });
});

describe("getSortLayout", () => {
  it("moves nothing until the card leaves its place", () => {
    expect(getShifts(card("b"), 1)).toEqual({ a: 0, c: 0 });
  });

  it("moves only the cards between the old place and the gap", () => {
    expect(getShifts(card("a"), 1)).toEqual({ b: -108, c: 0 });
    expect(getShifts(card("c"), 0)).toEqual({ a: 108, b: 108 });
  });

  it("closes the place of a card held over another column", () => {
    const { gap } = getSortLayout(cards, card("b"), null, 0);
    expect(gap).toBeNull();
    expect(getShifts(card("b"), null)).toEqual({ a: 0, c: -108 });
  });

  it("makes room for a card from another column", () => {
    expect(getShifts(card("new"), 1)).toEqual({ a: 0, b: 108, c: 108 });
  });

  it.each([
    ["a", 0, 0],
    ["a", 2, 216],
    ["b", 2, 216],
    ["c", 0, 0],
    ["c", 1, 108],
    ["new", 3, 324],
  ])("opens the gap of %s at %i where the card will be", (id, index, top) => {
    expect(getSortLayout(cards, card(id), index, 0).gap).toEqual({
      top,
      height: 100,
    });
  });

  it("opens the gap of an empty column under its other content", () => {
    expect(getSortLayout([], card("new"), 0, 40).gap?.top).toBe(40);
  });
});
