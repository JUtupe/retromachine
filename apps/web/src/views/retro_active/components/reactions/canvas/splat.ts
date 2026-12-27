import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { between } from "./actor";

const SKIN = "#d93d24";
const SHADE = "#8f2112";
const FLESH = "#f2745a";
const SEED = "#ffd98a";
const SHINE = "#ffb49f";
const LEAF = "#3f7a4a";

/** The green top of tomato.svg; its middle is at (32, 15). */
const leafPath = () =>
  new Path2D(
    "M32 18c-3 5-9 6-14 4 3-3 6-5 9-5-4-2-6-5-6-8 5 0 9 2 11 5 2-3 5-5 9-6 1 4-1 7-4 9 4 0 8 2 10 5-6 2-12 1-15-4z",
  );

const at = (angle: number, distance: number) =>
  [Math.cos(angle) * distance, Math.sin(angle) * distance] as const;

/** The middle of the stain: a round thing with uneven bulges. */
const addPuddle = (path: Path2D, radius: number) => {
  const bulges = Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * TURN + between(-0.13, 0.13);
    const [x, y] = at(
      angle,
      radius * (i % 2 ? between(0.7, 0.82) : between(0.98, 1.2)),
    );
    return [x * 1.08, y * 0.94] as const;
  });
  const middle = (index: number) => {
    const [x1, y1] = bulges[index % bulges.length];
    const [x2, y2] = bulges[(index + 1) % bulges.length];
    return [(x1 + x2) / 2, (y1 + y2) / 2] as const;
  };

  path.moveTo(...middle(bulges.length - 1));
  bulges.forEach((bulge, index) => {
    path.quadraticCurveTo(...bulge, ...middle(index));
  });
  path.closePath();
};

/** Juice that shot out and is still joined to the puddle. */
const addSquirt = (
  path: Path2D,
  radius: number,
  angle: number,
  length: number,
) => {
  const tip = radius * between(0.07, 0.15);
  const [x, y] = at(angle, length);
  const [sideX, sideY] = at(angle + TURN / 4, tip * 0.6);
  path.moveTo(...at(angle - 0.24, radius * 0.8));
  path.quadraticCurveTo(...at(angle - 0.03, radius), x - sideX, y - sideY);
  path.lineTo(x + sideX, y + sideY);
  path.quadraticCurveTo(
    ...at(angle + 0.03, radius),
    ...at(angle + 0.24, radius * 0.8),
  );
  path.closePath();
  path.moveTo(x + tip, y);
  path.arc(x, y, tip, 0, TURN);
};

const addDroplet = (path: Path2D, radius: number, angle: number) => {
  const [x, y] = at(angle, radius * between(1.45, 2.35));
  const size = radius * between(0.03, 0.1);
  path.moveTo(x + size, y);
  path.ellipse(x, y, size * 1.5, size, angle, 0, TURN);
};

/** Mostly to one side: an even star looks like a virus and not like a fruit. */
const createOutline = (radius: number) => {
  const path = new Path2D();
  const side = between(0, TURN);
  addPuddle(path, radius);
  for (let i = 0; i < 3; i++) {
    const length = radius * between(1.35, 1.95);
    addSquirt(path, radius, side + between(-0.75, 0.75), length);
  }
  for (let i = 0; i < 2; i++) {
    const length = radius * between(1.1, 1.35);
    addSquirt(path, radius, side + TURN / 2 + between(-1.3, 1.3), length);
  }
  for (let i = 0; i < 8; i++) {
    addDroplet(path, radius, side + between(-1.1, 1.1) * (i < 6 ? 1 : 3));
  }
  return path;
};

/** Three pieces of the inside, each with a row of seeds. */
const createInside = (radius: number) => {
  const flesh = new Path2D();
  const seeds = new Path2D();
  const turn = between(0, TURN);
  for (let piece = 0; piece < 3; piece++) {
    const angle = turn + (piece / 3) * TURN + between(-0.35, 0.35);
    const along = angle + 1.5;
    const [x, y] = at(angle, radius * between(0.38, 0.5));
    const length = radius * between(0.24, 0.34);
    const [endX, endY] = at(along, length);
    flesh.moveTo(x + endX, y + endY);
    flesh.ellipse(x, y, length, radius * between(0.13, 0.19), along, 0, TURN);
    for (const place of [-0.5, 0.05, 0.55]) {
      const [seedX, seedY] = [x + endX * place, y + endY * place];
      const width = radius * 0.062;
      seeds.moveTo(seedX + width, seedY);
      seeds.ellipse(seedX, seedY, width, radius * 0.036, angle, 0, TURN);
    }
  }
  return { flesh, seeds };
};

/** A stain that hits, then slowly drips down. Paints it around (0, 0). */
export const createSplat = (radius: number) => {
  const outline = createOutline(radius);
  const { flesh, seeds } = createInside(radius);
  const leaf = leafPath();
  const drips = [
    { side: -0.42, length: 0.8 },
    { side: 0.06, length: 1.5 },
    { side: 0.4, length: 1.1 },
  ].map(({ side, length }) => ({
    x: side * radius,
    width: radius * between(0.13, 0.2),
    length: radius * length * between(0.8, 1.3),
    pace: between(0.45, 0.9),
  }));

  const paintJuice = (
    context: CanvasRenderingContext2D,
    age: number,
    color: string,
  ) => {
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineCap = "round";
    for (const { x, width, length, pace } of drips) {
      const part = 1 - Math.exp(-Math.max(0, age - 0.18) * pace);
      const end = radius * 0.55 + length * part;
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(x, radius * 0.35);
      context.lineTo(x, end);
      context.stroke();
      context.beginPath();
      context.arc(x, end, width * 0.78, 0, TURN);
      context.fill();
    }
    context.fill(outline);
  };

  return (context: CanvasRenderingContext2D, age: number) => {
    const grow =
      age < 0.09
        ? 0.35 + (age / 0.09) * 0.8
        : 1.15 - 0.15 * clamp((age - 0.09) / 0.1);
    context.translate(0, clamp((age - 0.5) / 4) * radius * 0.35);
    context.scale(grow, grow);

    context.save();
    context.translate(0, radius * 0.09);
    paintJuice(context, age, SHADE);
    context.restore();
    paintJuice(context, age, SKIN);

    context.fillStyle = FLESH;
    context.fill(flesh);
    context.fillStyle = SEED;
    context.fill(seeds);
    context.strokeStyle = SHINE;
    context.lineWidth = radius * 0.08;
    context.beginPath();
    context.arc(0, 0, radius * 0.74, 3.5, 4.2);
    context.stroke();

    context.translate(radius * 0.08, -radius * 0.12);
    context.rotate(0.5);
    context.scale(radius / 52, radius / 52);
    context.translate(-32, -15);
    context.fillStyle = LEAF;
    context.fill(leaf);
  };
};
