import { present } from "../../../test/helpers";
import {
  compareLetters,
  compareVectors,
  groupBySimilarity,
} from "./similar-cards";

describe("groupBySimilarity", () => {
  it("joins what is alike and leaves out the rest", () => {
    const similarity = [
      [1, 0.1, 0.9, 0.2],
      [0.1, 1, 0.1, 0.1],
      [0.9, 0.1, 1, 0.1],
      [0.2, 0.1, 0.1, 1],
    ];
    expect(groupBySimilarity(similarity, 0.5)).toEqual([[0, 2]]);
  });

  it("does not chain texts that only share a neighbour", () => {
    // 1 is like 0 and like 2, but 0 and 2 have nothing in common.
    const similarity = [
      [1, 0.8, 0],
      [0.8, 1, 0.7],
      [0, 0.7, 1],
    ];
    expect(groupBySimilarity(similarity, 0.5)).toEqual([[0, 1]]);
  });

  it("works without any texts", () => {
    expect(groupBySimilarity([], 0.5)).toEqual([]);
  });
});

it("compares vectors", () => {
  expect(
    compareVectors([Float32Array.of(1, 0), Float32Array.of(0, 1)]),
  ).toEqual([
    [1, 0],
    [0, 1],
  ]);
});

it("compares letters regardless of case, punctuation and word endings", () => {
  const [first] = compareLetters([
    "Długie code review",
    "code review za długie!",
    "Nowy ekspres do kawy",
    "!!!",
  ]);
  expect(present(first[1])).toBeGreaterThan(0.5);
  expect(first[2]).toBeLessThan(0.1);
  expect(first[3]).toBe(0);
});
