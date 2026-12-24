import { useEffect, useState } from "react";
import {
  WARMUP_DRAW_MS,
  WARMUP_GAMES,
  type WarmupState,
} from "shared/model/warmup/warmup";

const CHANNEL_COUNT = WARMUP_GAMES.length;
const FLIP_COUNT = 19;
/** Only channels that stay on this long show a picture between the noise. */
const PICTURE_FROM_MS = 345;
const NOISE_MS = 110;

interface Flip {
  /** Milliseconds since the start of the draw. */
  at: number;
  channel: number;
  pictureAt: number | null;
}

/** Channels flip quickly at first and slow down before stopping on `target`. */
const planFlips = (target: number): Flip[] => {
  const weights = Array.from(
    { length: FLIP_COUNT },
    (_, index) => 70 + 590 * ((index + 1) / FLIP_COUNT) ** 3,
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);

  let at = 0;
  return weights.map((weight, index) => {
    const length = (weight / total) * WARMUP_DRAW_MS;
    const flipsLeft = FLIP_COUNT - 1 - index;
    const hasPicture = flipsLeft > 0 && length > PICTURE_FROM_MS;
    const flip = {
      at,
      channel:
        (target + CHANNEL_COUNT * FLIP_COUNT - flipsLeft) % CHANNEL_COUNT,
      pictureAt: hasPicture ? at + NOISE_MS : null,
    };
    at += length;
    return flip;
  });
};

/** The knob only turns clockwise, so its position keeps growing. */
const turnTo = (position: number, channel: number) =>
  position +
  ((channel - (position % CHANNEL_COUNT) + CHANNEL_COUNT) % CHANNEL_COUNT);

interface ChannelDraw {
  /** Index of the channel the TV is on; null before the first draw. */
  channel: number | null;
  /** Steps the knob has made so far; one step is one channel. */
  knobPosition: number;
  hasPicture: boolean;
}

/** Turns the draw known from the server into flipping through the channels. */
export const useChannelDraw = (
  { status, gameId, drawEndsAt }: WarmupState,
  getServerTime: () => number,
): ChannelDraw => {
  const isDrawing = status === "drawing";
  const foundIndex = WARMUP_GAMES.findIndex(({ id }) => id === gameId);
  const target = foundIndex === -1 ? null : foundIndex;
  const [position, setPosition] = useState(target ?? 0);
  const [hasPicture, setHasPicture] = useState(false);

  useEffect(() => {
    if (!isDrawing || target === null || drawEndsAt === null) return;

    const elapsed = WARMUP_DRAW_MS - (drawEndsAt - getServerTime());
    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = (at: number, run: () => void) => {
      if (at >= elapsed) timers.push(setTimeout(run, at - elapsed));
    };
    for (const { at, channel, pictureAt } of planFlips(target)) {
      schedule(at, () => {
        setHasPicture(false);
        setPosition((current) => turnTo(current, channel));
      });
      if (pictureAt !== null) schedule(pictureAt, () => setHasPicture(true));
    }

    return () => timers.forEach(clearTimeout);
  }, [isDrawing, target, drawEndsAt, getServerTime]);

  if (isDrawing) {
    return {
      channel: position % CHANNEL_COUNT,
      knobPosition: position,
      hasPicture,
    };
  }
  return {
    channel: target,
    knobPosition: target === null ? position : turnTo(position, target),
    hasPicture: true,
  };
};
