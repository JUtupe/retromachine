import {
  MAX_LOGO_BYTES,
  MAX_LOGO_SIDE,
} from "shared/model/organization/organization.logo";
import { isLogoPng } from "./organization-logo";

const png = (width: number, height: number, bytes = 100) => {
  const image = Buffer.alloc(bytes);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(image);
  image.writeUInt32BE(13, 8);
  image.write("IHDR", 12, "latin1");
  image.writeUInt32BE(width, 16);
  image.writeUInt32BE(height, 20);
  return image;
};

describe("isLogoPng", () => {
  it.each([
    ["the biggest", png(MAX_LOGO_SIDE, MAX_LOGO_SIDE, MAX_LOGO_BYTES)],
    ["a wide", png(MAX_LOGO_SIDE, 1)],
  ])("accepts %s logo", (_, image) => {
    expect(isLogoPng(image)).toBe(true);
  });

  it.each([
    ["an empty file", Buffer.alloc(0)],
    ["a cut file", png(10, 10).subarray(0, 23)],
    ["an SVG", Buffer.from(`<svg onload="alert(1)">${" ".repeat(50)}</svg>`)],
    [
      "a page",
      Buffer.from(`<!doctype html><script></script>${" ".repeat(50)}`),
    ],
    ["an image without sides", png(0, 10)],
    ["an image that is too wide", png(MAX_LOGO_SIDE + 1, 10)],
    ["an image that is too high", png(10, 50_000)],
    ["a file that is too big", png(10, 10, MAX_LOGO_BYTES + 1)],
  ])("refuses %s", (_, image) => {
    expect(isLogoPng(image)).toBe(false);
  });
});
