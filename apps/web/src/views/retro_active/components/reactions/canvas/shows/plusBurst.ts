import { COLORS, clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { type Actor, between, pick } from "../actor";

const SMALL_COLORS = [
  COLORS.teal,
  COLORS.mustard,
  COLORS.tangerine,
  COLORS.mint,
];
/** Seconds: it hits the screen, stays there and bursts. */
const HIT_AT = 0.18;
const BURST_AT = 0.75;
const BURST_SECONDS = 0.16;

/** With `depth` it is as thick as the button on the wheel. */
const drawPlus = (
  context: CanvasRenderingContext2D,
  size: number,
  color: string,
  depth = 0,
) => {
  context.font = `800 ${size}px "Rubik Variable", sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.lineWidth = size * 0.16;
  context.strokeStyle = COLORS.cream;
  context.strokeText("+1", 0, 0);
  if (depth > 0) {
    context.strokeText("+1", 0, depth);
    context.fillStyle = COLORS.forest;
    context.fillText("+1", 0, depth);
    context.fillText("+1", 0, depth / 2);
  }
  context.fillStyle = color;
  context.fillText("+1", 0, 0);
};

const createBigPlus = (): Actor => ({
  layer: "show",
  draw: (context, age) => {
    const { innerWidth: width, innerHeight: height } = window;
    const size = Math.min(width * 0.5, height * 0.55);
    const fall = clamp(age / HIT_AT) ** 2;
    const time = Math.max(0, age - HIT_AT);
    const wobble = Math.exp(-time * 9) * Math.sin(time * 34) * 0.12;
    const burst = clamp((age - BURST_AT) / BURST_SECONDS);

    context.translate(width / 2, height * 0.46);
    context.rotate(-0.12);
    context.globalAlpha = fall * (1 - burst);
    const scale = 3 - 2 * fall + burst * 0.45;
    context.scale(scale * (1 + wobble), scale * (1 - wobble));
    drawPlus(context, size, COLORS.teal, size * 0.07);
    return burst < 1;
  },
});

const createSmallPlus = (): Actor => {
  const color = pick(SMALL_COLORS);
  const direction = between(0, TURN);
  const reach = between(0.15, 0.75);
  const lifetime = between(1, 1.9);
  const size = between(22, 60);
  const spin = between(-1.2, 1.2);
  return {
    layer: "show",
    draw: (context, age) => {
      const time = age - BURST_AT;
      if (time < 0) return true;
      const { innerWidth: width, innerHeight: height } = window;
      const flight = 1 - Math.exp(-time * 4.5);
      context.globalAlpha = clamp((lifetime - time) * 2.5);
      context.translate(
        width / 2 + Math.cos(direction) * reach * width * flight,
        // They slow down and then float up.
        height * 0.46 +
          Math.sin(direction) * reach * height * flight -
          time * time * 60,
      );
      context.rotate(spin * flight);
      drawPlus(context, size, color);
      return time < lifetime;
    },
  };
};

/** A huge +1 hits the screen and bursts into dozens of small ones. */
export const createPlusBurst = (): Actor[] => [
  ...Array.from(
    { length: Math.max(30, Math.round(window.innerWidth / 18)) },
    createSmallPlus,
  ),
  createBigPlus(),
];
