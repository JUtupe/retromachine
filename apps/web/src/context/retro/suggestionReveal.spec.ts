import type { CardSuggestion } from "shared/model/retro/retroRoom.interface";
import { describe, expect, test } from "vitest";
import {
  advanceReveal,
  getShownSuggestions,
  type SuggestionReveal,
  startReveal,
} from "./suggestionReveal";

const suggestions: CardSuggestion[] = [
  { id: "first", cardIds: ["a", "b", "c"] },
  { id: "second", cardIds: ["d", "e"] },
];
const ids = suggestions.map(({ id }) => id);

describe("showing new suggestions", () => {
  test("brings the cards one by one, suggestion after suggestion", () => {
    const steps: string[][][] = [];
    let reveal: SuggestionReveal | null = startReveal(ids);
    while (reveal) {
      steps.push(
        getShownSuggestions(suggestions, reveal).map((it) => it.cardIds),
      );
      reveal = advanceReveal(reveal, suggestions);
    }
    expect(steps).toEqual([
      [],
      [["a", "b"]],
      [["a", "b", "c"]],
      [["a", "b", "c"]],
      [
        ["a", "b", "c"],
        ["d", "e"],
      ],
    ]);
  });

  test("shows everything when nothing is being revealed", () => {
    expect(startReveal([])).toBeNull();
    expect(getShownSuggestions(suggestions, null)).toEqual(suggestions);
  });

  test("goes on when a suggestion disappears", () => {
    const reveal = startReveal(ids);
    const [, second] = suggestions;
    expect(reveal && advanceReveal(reveal, [second])).toMatchObject({
      queue: ["second"],
      shown: 1,
    });
    expect(reveal && advanceReveal(reveal, [])).toBeNull();
  });
});
