import { describe, expect, test } from "vitest";
import {
  addSample,
  getLandingPoint,
  getPartOf,
  getPointIn,
  getTurn,
  type PointerSample,
} from "./geometry";

const area = { width: 1000, bottom: 600, canDrop: true };
const box = { left: 100, top: 50, width: 200, height: 80 };

/** A hand that moves with one speed (in pixels per ms) and lets go. */
const swing = (from: number[], speed: number[], duration = 100) => {
  let samples: PointerSample[] = [];
  for (let time = 0; time <= duration; time += 10) {
    const [x, y] = from.map((start, axis) => start + speed[axis] * time);
    samples = addSample(samples, { x, y, time });
  }
  return samples;
};

test("a place on a card is the same place on a card of another size", () => {
  const part = getPartOf(box, { x: 150, y: 90 });
  expect(part).toEqual({ x: 0.25, y: 0.5 });
  const bigger = { left: 0, top: 0, width: 400, height: 400 };
  expect(getPointIn(bigger, part.x, part.y)).toEqual({ x: 100, y: 200 });
  expect(getPartOf(box, { x: 0, y: 999 })).toEqual({ x: 0, y: 1 });
});

describe("getLandingPoint", () => {
  test("a thing that is dropped lands under the hand", () => {
    const samples = [{ x: 300, y: 200, time: 0 }];
    expect(getLandingPoint(samples, 300, area)).toEqual({ x: 300, y: 200 });
  });

  test("a thing that is flicked flies on in the same direction", () => {
    const landing = getLandingPoint(swing([500, 550], [0, -1]), 100, area);
    expect(landing?.x).toBeCloseTo(500);
    expect(landing?.y).toBeLessThan(300);
  });

  test("a flick can start and end on the toolbar", () => {
    const landing = getLandingPoint(swing([500, 760], [0, -1]), 100, area);
    expect(landing?.y).toBeLessThan(area.bottom);
  });

  test("a thing put back is not thrown, but it can be flicked from there", () => {
    const wheel = { ...area, canDrop: false };
    const samples = [{ x: 300, y: 500, time: 0 }];
    expect(getLandingPoint(samples, 300, wheel)).toBeNull();
    expect(
      getLandingPoint(swing([300, 500], [0, -1]), 100, wheel),
    ).not.toBeNull();
  });

  test("the strongest throw stays on the screen", () => {
    const landing = getLandingPoint(swing([500, 550], [9, -9]), 100, area);
    expect(landing?.x).toBeLessThan(area.width);
    expect(landing?.y).toBeGreaterThan(0);
  });

  test("a hand that stops before letting go does not flick", () => {
    const samples = addSample(swing([500, 550], [0, -2]), {
      x: 500,
      y: 350,
      time: 400,
    });
    expect(getLandingPoint(samples, 410, area)).toEqual({ x: 500, y: 350 });
  });
});

test("getTurn goes the shorter way round", () => {
  expect(getTurn(0, 1)).toBeCloseTo(1);
  expect(getTurn(3, -3)).toBeCloseTo(2 * Math.PI - 6);
  expect(getTurn(-3, 3)).toBeCloseTo(6 - 2 * Math.PI);
});
