import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { type Actor, between, pick } from "../actor";
import { type Sprite, smooth } from "./sprite";

const PETAL_COLORS = ["#e4608b", "#b93766", "#f39ab7", "#fbd3df"];
const WITHER_AT = 3.5;
const WITHER_SECONDS = 0.8;
/** From the back; the front ones are bigger and lower. */
const ROWS = [
  { gap: 78, size: 150, lift: 0.98, delay: 0 },
  { gap: 92, size: 185, lift: 0.7, delay: 0.25 },
];

const createRow = (
  rose: Sprite,
  { gap, size, lift, delay }: (typeof ROWS)[number],
): Actor[] => {
  const count = Math.ceil(window.innerWidth / gap) + 1;
  return Array.from({ length: count }, (_, index) => {
    const place = (index + between(-0.25, 0.25)) / (count - 1);
    const height = size * between(0.85, 1.15);
    const tilt = between(-0.3, 0.3);
    const shift = between(0, TURN);
    // They come up from the middle to both sides.
    const growAt = delay + Math.abs(place - 0.5) * 1.1 + between(0, 0.2);
    return {
      layer: "show",
      draw: (context, age) => {
        const time = age - growAt;
        if (time < 0) return true;
        const spring = 1 - Math.exp(-time * 6) * Math.cos(time * 11);
        const grown = spring - smooth((age - WITHER_AT) / WITHER_SECONDS) * 1.3;
        context.translate(
          place * window.innerWidth,
          window.innerHeight + height * (0.5 - lift * grown),
        );
        context.rotate(tilt + Math.sin(age * 2 + shift) * 0.06);
        rose(context, height);
        return age < WITHER_AT + WITHER_SECONDS;
      },
    };
  });
};

const createPetal = (): Actor => {
  const color = pick(PETAL_COLORS);
  const place = Math.random();
  const startAt = between(0, 2.4);
  const speed = between(190, 360);
  const size = between(6, 13);
  const sway = between(20, 60);
  const pace = between(1.4, 3);
  const shift = between(0, TURN);
  return {
    layer: "show",
    draw: (context, age) => {
      const time = age - startAt;
      if (time < 0) return true;
      const y = time * speed - 20;
      context.globalAlpha = clamp((WITHER_AT + 1 - age) * 2);
      context.fillStyle = color;
      context.translate(
        place * window.innerWidth + Math.sin(time * pace + shift) * sway,
        y,
      );
      context.rotate(shift + Math.sin(time * pace) * 1.2);
      context.scale(1, 0.5 + 0.4 * Math.cos(time * pace * 2 + shift));
      context.beginPath();
      context.moveTo(0, -size);
      context.bezierCurveTo(size * 1.3, -size, size, size, 0, size);
      context.bezierCurveTo(-size, size, -size * 1.3, -size, 0, -size);
      context.fill();
      return y < window.innerHeight + 20 && age < WITHER_AT + 1;
    },
  };
};

/** Roses grow along the bottom edge and petals fall on them. */
export const createRoseBed = (rose: Sprite): Actor[] => [
  ...Array.from(
    { length: Math.max(50, Math.round(window.innerWidth / 10)) },
    createPetal,
  ),
  ...ROWS.flatMap((row) => createRow(rose, row)),
];
