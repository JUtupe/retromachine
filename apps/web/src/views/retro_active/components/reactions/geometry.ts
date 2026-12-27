import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";

/** All points and boxes are in pixels of the window, like `clientX`. */
export interface Point {
  x: number;
  y: number;
}

export type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

export const getCenter = ({ left, top, width, height }: Box): Point => ({
  x: left + width / 2,
  y: top + height / 2,
});

export const getPointIn = (box: Box, x: number, y: number): Point => ({
  x: box.left + box.width * x,
  y: box.top + box.height * y,
});

/** The opposite of `getPointIn`; what is outside comes to the nearest edge. */
export const getPartOf = (box: Box, point: Point): Point => ({
  x: clamp((point.x - box.left) / box.width),
  y: clamp((point.y - box.top) / box.height),
});

export const getDistance = (from: Point, to: Point) =>
  Math.hypot(to.x - from.x, to.y - from.y);

export const getHeading = (from: Point, to: Point) =>
  Math.atan2(to.y - from.y, to.x - from.x);

/** The shorter way from one angle to another; negative to the left. */
export const getTurn = (from: number, to: number) => {
  const turn = to - from;
  if (turn > Math.PI) return turn - TURN;
  return turn < -Math.PI ? turn + TURN : turn;
};

export interface PointerSample extends Point {
  /** `timeStamp` of the event, in milliseconds. */
  time: number;
}

/** The hand's speed is taken from this much time before it lets go. */
const SWING_MS = 90;
const FLICK_SPEED = 0.45;
/** How long a flicked thing keeps the speed of the hand. */
const FLIGHT_MS = 230;
const EDGE = 26;

/** Forgets what the hand did before its last swing. */
export const addSample = (
  samples: readonly PointerSample[],
  sample: PointerSample,
): PointerSample[] => [
  ...samples.filter(({ time }) => sample.time - time <= SWING_MS),
  sample,
];

/**
 * Where a thing lands: further on when it was flicked, right under the hand
 * when it was dropped. Null when it was only put back.
 */
export const getLandingPoint = (
  samples: readonly PointerSample[],
  releasedAt: number,
  area: { width: number; bottom: number; canDrop: boolean },
): Point | null => {
  const last = samples.at(-1);
  if (!last) return null;
  const first = samples[0];
  const duration = Math.max(16, releasedAt - first.time);
  const speed = {
    x: (last.x - first.x) / duration,
    y: (last.y - first.y) / duration,
  };
  const isFlick = Math.hypot(speed.x, speed.y) > FLICK_SPEED;
  if (!isFlick && !area.canDrop) return null;

  const flight = isFlick ? FLIGHT_MS : 0;
  return {
    x: clamp(last.x + speed.x * flight, EDGE, area.width - EDGE),
    y: clamp(last.y + speed.y * flight, EDGE, area.bottom - EDGE),
  };
};
