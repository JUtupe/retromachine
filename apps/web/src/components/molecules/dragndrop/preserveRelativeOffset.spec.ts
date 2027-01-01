import { describe, expect, it } from "vitest";
import { getRelativeOffset } from "./preserveRelativeOffset";

const source = { x: 100, y: 50, width: 400, height: 200 };
const preview = { width: 200, height: 150 };

describe("getRelativeOffset", () => {
  it("holds the preview at the same relative place as the source", () => {
    expect(getRelativeOffset({ x: 400, y: 100 }, source, preview)).toEqual({
      x: 150,
      y: 37.5,
    });
  });

  it("keeps the pointer on the preview", () => {
    expect(getRelativeOffset({ x: 90, y: 999 }, source, preview)).toEqual({
      x: 0,
      y: 150,
    });
  });

  it("does not divide by the size of an empty source", () => {
    const empty = { x: 0, y: 0, width: 0, height: 0 };

    expect(getRelativeOffset({ x: 5, y: 5 }, empty, preview)).toEqual({
      x: 0,
      y: 0,
    });
  });
});
