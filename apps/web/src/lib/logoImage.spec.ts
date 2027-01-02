import { describe, expect, it } from "vitest";
import { fitLogo, parseViewBox } from "@/lib/logoImage";

describe("fitLogo", () => {
  it("shrinks a big image and keeps its proportions", () => {
    expect(fitLogo({ width: 1024, height: 512 })).toEqual({
      width: 256,
      height: 128,
    });
    expect(fitLogo({ width: 300, height: 900 })).toEqual({
      width: 85,
      height: 256,
    });
  });

  it("enlarges only drawings, which do not lose quality", () => {
    const icon = { width: 24, height: 12 };
    expect(fitLogo(icon)).toEqual(icon);
    expect(fitLogo(icon, true)).toEqual({ width: 256, height: 128 });
  });

  it("leaves at least one pixel of a very narrow image", () => {
    expect(fitLogo({ width: 5000, height: 2 })).toEqual({
      width: 256,
      height: 1,
    });
  });
});

describe("parseViewBox", () => {
  it("reads the size, whatever separates the numbers", () => {
    const size = { width: 120, height: 40.5 };
    expect(parseViewBox("0 0 120 40.5")).toEqual(size);
    expect(parseViewBox(" -10,-10, 120,40.5 ")).toEqual(size);
  });

  it.each([
    null,
    "",
    "0 0 120",
    "0 0 0 40",
    "a b c d",
  ])("finds no size in %j", (viewBox) => {
    expect(parseViewBox(viewBox)).toBeUndefined();
  });
});
