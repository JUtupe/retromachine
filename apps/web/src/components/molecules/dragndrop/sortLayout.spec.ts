import { describe, expect, it } from "vitest";
import {
  type DraggedItem,
  findDropTarget,
  getNeighbours,
  getSortLayout,
  type ItemBox,
} from "./sortLayout";

// 100 high with 8 between them, so a card of this height shifts others by 108.
const cards: ItemBox[] = ["a", "b", "c"].map((id, index) => ({
  id,
  top: index * 108,
  bottom: index * 108 + 100,
  section: 0,
  edge: 0.5,
}));
const card = (id: string, section = 0): DraggedItem => ({
  id,
  height: 100,
  section,
  parentId: null,
});

const findGapIndex = (...args: Parameters<typeof findDropTarget>) =>
  findDropTarget(...args).gapIndex;
const between = (gapIndex: number | null) => ({ gapIndex, onItemId: null });

const getShifts = (dragged: DraggedItem, gapIndex: number | null) =>
  Object.fromEntries(
    getSortLayout(cards, dragged, between(gapIndex), 0).shifts,
  );

describe("findDropTarget", () => {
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
      previousId: "a",
      nextId: null,
    });
    expect(getNeighbours(sections, card("new", 1), 1)).toEqual({
      previousId: null,
      nextId: "b",
    });
  });
});

describe("dropping a card onto another one", () => {
  const stackable = cards.map((box) => ({ ...box, edge: 0.25 }));

  it.each([
    ["the top quarter", 130, { gapIndex: 1, onItemId: null }],
    ["the middle", 134, { gapIndex: null, onItemId: "b" }],
    ["the middle", 182, { gapIndex: null, onItemId: "b" }],
    ["the bottom quarter", 185, { gapIndex: 2, onItemId: null }],
  ])("finds %s of a card at %i", (_name, y, target) => {
    expect(findDropTarget(stackable, card("new"), y, null)).toEqual(target);
  });

  it("keeps the gap open on the way through the middle of a card", () => {
    // The gap is above `b`, which is therefore between 216 and 316.
    const find = (y: number) => findDropTarget(stackable, card("new"), y, 1);
    expect(find(230)).toEqual({ gapIndex: 1, onItemId: null });
    expect(find(260)).toEqual({ gapIndex: 1, onItemId: "b" });
    expect(find(300)).toEqual({ gapIndex: 2, onItemId: null });
  });

  it("gives the same target again while the pointer stays", () => {
    for (const edge of [0, 0.25, 0.5]) {
      const items = cards.map((box) => ({ ...box, edge }));
      for (const id of ["a", "b", "c", "new"]) {
        for (const start of [null, 0, 1, 2]) {
          for (let y = -20; y < 500; y++) {
            const target = findDropTarget(items, card(id), y, start);
            expect(findDropTarget(items, card(id), y, target.gapIndex)).toEqual(
              target,
            );
          }
        }
      }
    }
  });

  it("highlights the other card and shows no gap", () => {
    const target = { gapIndex: 1, onItemId: "b" };
    const layout = getSortLayout(stackable, card("new"), target, 0);
    expect(layout.highlightedId).toBe("b");
    expect(layout.gap).toBeNull();
    expect(layout.shifts.get("b")).toBe(108);
  });

  it("does not highlight the group that the card is in already", () => {
    const child = { ...card("child"), parentId: "b" };
    const target = { gapIndex: null, onItemId: "b" };
    const layout = getSortLayout(stackable, child, target, 0);
    expect(layout.highlightedId).toBeNull();
  });
});

describe("getNeighbours", () => {
  it("does not count the dragged card", () => {
    expect(getNeighbours(cards, card("a"), 1)).toEqual({
      previousId: "b",
      nextId: "c",
    });
    expect(getNeighbours(cards, card("b"), 2)).toEqual({
      previousId: "c",
      nextId: null,
    });
  });

  it("has none when the card stays where it was", () => {
    expect(getNeighbours(cards, card("b"), 1)).toBeNull();
  });

  it("has nobody to name in an empty column", () => {
    expect(getNeighbours([], card("new"), 0)).toEqual({
      previousId: null,
      nextId: null,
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
    const { gap } = getSortLayout(cards, card("b"), between(null), 0);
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
    expect(getSortLayout(cards, card(id), between(index), 0).gap).toEqual({
      top,
      height: 100,
    });
  });

  it("opens the gap of an empty column under its other content", () => {
    expect(getSortLayout([], card("new"), between(0), 40).gap?.top).toBe(40);
  });
});
