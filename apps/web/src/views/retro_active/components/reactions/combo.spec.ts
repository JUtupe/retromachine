import { expect, test } from "vitest";
import { getComboTier, getMilestone } from "./combo";

test.each([
  { before: 0, after: 4, milestone: null },
  { before: 4, after: 5, milestone: 5 },
  { before: 5, after: 6, milestone: null },
  // Many clicks come at once from the others: only the last one counts.
  { before: 3, after: 12, milestone: 10 },
  { before: 19, after: 21, milestone: 20 },
  { before: 20, after: 29, milestone: null },
  { before: 95, after: 101, milestone: 100 },
])("+$before to +$after celebrates $milestone", ({
  before,
  after,
  milestone,
}) => {
  expect(getMilestone(before, after)).toBe(milestone);
});

test("a combo changes its look at 5, 10 and 20", () => {
  expect([1, 4, 5, 9, 10, 19, 20, 200].map(getComboTier)).toEqual([
    0, 0, 1, 1, 2, 2, 3, 3,
  ]);
});
