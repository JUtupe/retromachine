import { describe, expect, it } from "vitest";
import {
  addRecentMove,
  getNewMoves,
  getShifts,
  getUserColor,
  type Places,
} from "@/components/molecules/card_motion/movement";

const at = (y: number, x = 0) => ({ x, y });

const places = (
  items: Record<string, { x: number; y: number }>,
  cards = items,
): Places => ({
  items: new Map(Object.entries(items)),
  cards: new Map(Object.entries(cards)),
});

const itself = (id: string) => id;

describe("getShifts", () => {
  it("moves the card and those that make room for it", () => {
    const { items, cards } = getShifts(
      places({ a: at(0), b: at(150), c: at(0, 300), d: at(300) }),
      places({ a: at(0), c: at(150), b: at(300), d: at(300) }),
      itself,
    );
    expect(Object.fromEntries(items)).toEqual({
      c: { x: 300, y: -150 },
      b: { x: 0, y: -150 },
    });
    // The items take their cards along.
    expect(cards.size).toBe(0);
  });

  it("moves a card into a group from where it was", () => {
    const { items, cards } = getShifts(
      places({ a: at(0), b: at(150), c: at(300) }),
      places(
        { b: at(0), c: at(240) },
        // The label of the group is above its cards.
        { b: at(28), a: at(90), c: at(240) },
      ),
      (id) => (id === "a" ? "b" : id),
    );
    expect(Object.fromEntries(items)).toEqual({ b: at(150), c: at(60) });
    expect(Object.fromEntries(cards)).toEqual({ b: at(-28), a: at(-240) });
  });

  it("moves a card out of a group from where it was", () => {
    const { items, cards } = getShifts(
      places({ a: at(0) }, { a: at(28), b: at(90) }),
      places({ a: at(0), b: at(150) }),
      itself,
    );
    expect(Object.fromEntries(items)).toEqual({ b: at(-60) });
    expect(Object.fromEntries(cards)).toEqual({ a: at(28) });
  });

  it("leaves a card that was not there before", () => {
    const { items, cards } = getShifts(
      places({ a: at(0) }),
      places({ new: at(0), a: at(150) }),
      itself,
    );
    expect([...items.keys()]).toEqual(["a"]);
    expect(cards.size).toBe(0);
  });
});

describe("recent moves", () => {
  const first = { id: "1", cardId: "a", userId: "ola" };
  const other = { id: "2", cardId: "b", userId: "ola" };
  const second = { id: "3", cardId: "a", userId: "jan" };

  it("marks a card with its last move only", () => {
    expect(addRecentMove([first, other], second)).toEqual([other, second]);
  });

  it("finds the moves to show, also of a card moved again", () => {
    expect(getNewMoves([first, other], [other, second])).toEqual([second]);
    expect(getNewMoves([first, other], [other])).toEqual([]);
  });
});

describe("getUserColor", () => {
  it("gives everyone in a team another color, the same for all who look", () => {
    const team = ["ola", "jan", "ewa", "adam"];
    const colors = team.map((id) => getUserColor(id, team));
    expect(new Set(colors).size).toBe(4);
    expect(team.map((id) => getUserColor(id, team.toReversed()))).toEqual(
      colors,
    );
  });

  it("has a color for somebody who has just left the team", () => {
    expect(getUserColor("gone", ["ola"])).toMatch(/^#/);
  });
});
