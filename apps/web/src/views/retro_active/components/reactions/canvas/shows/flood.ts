import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { type Actor, between } from "../actor";
import { type Sprite, smooth } from "./sprite";

const JUICE = "#d93d24";
const DEPTH = "#a92a17";
const SHADE = "#8f2112";
const SHINE = "#f2745a";
const SEED = "#ffd98a";
const LEAF = "#3f7a4a";
const VEIN = "#7fae76";

/** Seconds from the start. The page cannot be seen for less than two of them. */
const FULL_AT = 1.5;
const DRAIN_AT = 2.7;
const EMPTY_AT = 4.1;
const LIFETIME = 5.2;
/** The surface when it is full, as a part of the height. */
const FULL_LEVEL = 0.1;

const getLevel = (age: number, height: number) => {
  const rise = smooth((age - 0.35) / (FULL_AT - 0.35));
  const drain = smooth((age - DRAIN_AT) / (EMPTY_AT - DRAIN_AT));
  return height * (1.12 + (FULL_LEVEL - 1.12) * (rise - drain));
};

const getWave = (x: number, age: number, shift: number) =>
  Math.sin(x / 95 + age * 3 + shift) * 10 +
  Math.sin(x / 38 - age * 4.2 + shift * 2) * 4;

const fillPool = (
  context: CanvasRenderingContext2D,
  level: number,
  age: number,
  shift: number,
) => {
  const { innerWidth: width, innerHeight: height } = window;
  context.beginPath();
  context.moveTo(0, height);
  for (let x = 0; x <= width + 12; x += 12) {
    context.lineTo(x, level + getWave(x, age, shift));
  }
  context.lineTo(width, height);
  context.fill();
};

/** Juice poured from above: streams with round ends, joined at the top. */
const createCurtain = () => {
  const count = Math.max(6, Math.round(window.innerWidth / 74));
  const streams = Array.from({ length: count }, () => ({
    radius: between(13, 25),
    delay: between(0, 0.4),
    pace: between(0.75, 1.1),
    sag: between(0.75, 1),
  }));

  return (context: CanvasRenderingContext2D, age: number) => {
    const { innerWidth: width, innerHeight: height } = window;
    const gap = width / count;
    // It stops pouring when there is enough, and the rest falls into the pool.
    const top = height * 1.3 * clamp((age - 1.1) / 0.8) ** 2;
    if (top > height) return;
    const sheet = height * 1.1 * clamp((age - 0.2) / 1.3) ** 2;
    const tips = streams.map(({ delay, pace, radius }) =>
      Math.max(
        sheet + radius * 2.4,
        height * 1.25 * clamp(((age - delay) * pace) / 1.05) ** 1.7,
      ),
    );

    const trace = () => {
      context.beginPath();
      context.moveTo(0, top);
      context.lineTo(0, sheet);
      let [lastX, lastY] = [0, sheet];
      streams.forEach(({ radius, sag }, index) => {
        const middle = (index + 0.5) * gap;
        const [left, right] = [middle - radius, middle + radius];
        const nextX = (index + 1) * gap;
        const nextY = sheet * sag;
        const tip = tips[index];
        context.bezierCurveTo(
          (lastX + left) / 2,
          lastY,
          left,
          lastY,
          left,
          lastY + radius * 1.4,
        );
        context.lineTo(left, tip - radius);
        context.arc(middle, tip - radius, radius, TURN / 2, 0, true);
        context.lineTo(right, nextY + radius * 1.4);
        context.bezierCurveTo(
          right,
          nextY,
          (right + nextX) / 2,
          nextY,
          nextX,
          nextY,
        );
        [lastX, lastY] = [nextX, nextY];
      });
      context.lineTo(width, top);
      context.closePath();
    };

    context.save();
    context.translate(0, 9);
    context.fillStyle = SHADE;
    trace();
    context.fill();
    context.restore();
    // Darker at the top, or the tomatoes in front of it could not be seen.
    const juice = context.createLinearGradient(0, top, 0, sheet + height * 0.2);
    juice.addColorStop(0, DEPTH);
    juice.addColorStop(1, JUICE);
    context.fillStyle = juice;
    trace();
    context.fill();

    context.strokeStyle = SHINE;
    context.lineCap = "round";
    streams.forEach(({ radius }, index) => {
      const x = (index + 0.5) * gap - radius * 0.45;
      const end = tips[index] - radius * 1.1;
      context.lineWidth = radius * 0.24;
      context.beginPath();
      context.moveTo(x, Math.max(top, end - radius * 3));
      context.lineTo(x, Math.max(top, end));
      context.stroke();
    });
  };
};

const drawSeed = (context: CanvasRenderingContext2D, size: number) => {
  context.fillStyle = SHINE;
  context.beginPath();
  context.ellipse(0, 0, size * 1.9, size * 1.4, 0, 0, TURN);
  context.fill();
  context.fillStyle = SEED;
  context.beginPath();
  context.moveTo(-size, 0);
  context.quadraticCurveTo(size * 0.2, -size * 0.95, size, 0);
  context.quadraticCurveTo(size * 0.2, size * 0.95, -size, 0);
  context.fill();
};

const drawLeaf = (context: CanvasRenderingContext2D, size: number) => {
  context.fillStyle = LEAF;
  context.beginPath();
  context.moveTo(-size, 0);
  context.bezierCurveTo(
    -size * 0.4,
    -size * 0.8,
    size * 0.5,
    -size * 0.7,
    size,
    0,
  );
  context.bezierCurveTo(
    size * 0.5,
    size * 0.7,
    -size * 0.4,
    size * 0.8,
    -size,
    0,
  );
  context.fill();
  context.strokeStyle = VEIN;
  context.lineWidth = size * 0.07;
  context.beginPath();
  context.moveTo(-size * 1.25, 0);
  context.lineTo(size * 0.7, 0);
  for (const place of [-0.35, 0.05, 0.4]) {
    context.moveTo(size * place, 0);
    context.lineTo(size * (place + 0.28), -size * 0.3);
    context.moveTo(size * place, 0);
    context.lineTo(size * (place + 0.28), size * 0.3);
  }
  context.stroke();
};

const drawSlice = (context: CanvasRenderingContext2D, size: number) => {
  context.fillStyle = SHADE;
  context.beginPath();
  context.arc(0, 0, size, 0, TURN);
  context.fill();
  context.fillStyle = SHINE;
  context.beginPath();
  context.arc(0, 0, size * 0.9, 0, TURN);
  context.fill();
  for (let cell = 0; cell < 5; cell++) {
    context.save();
    context.rotate((cell / 5) * TURN);
    context.translate(size * 0.52, 0);
    context.fillStyle = "#c93a20";
    context.beginPath();
    context.ellipse(0, 0, size * 0.27, size * 0.22, 0, 0, TURN);
    context.fill();
    context.fillStyle = SEED;
    for (const side of [-0.09, 0.09]) {
      context.beginPath();
      context.ellipse(0, size * side, size * 0.08, size * 0.04, 0, 0, TURN);
      context.fill();
    }
    context.restore();
  }
};

const INGREDIENTS = { seed: drawSeed, leaf: drawLeaf, slice: drawSlice };

/** What swims in it. Goes down together with the surface. */
const createIngredients = () => {
  const area = window.innerWidth * window.innerHeight;
  const make = (kind: keyof typeof INGREDIENTS, count: number, size: number) =>
    Array.from({ length: Math.ceil(count) }, () => ({
      draw: INGREDIENTS[kind],
      x: Math.random(),
      depth: between(0.12, 0.98),
      size: size * between(0.75, 1.25),
      angle: between(0, TURN),
      turn: between(-0.5, 0.5),
      sway: between(8, 24),
      pace: between(0.8, 1.7),
    }));
  const all = [
    ...make("seed", Math.min(70, area / 15000), 9),
    ...make("slice", Math.min(9, area / 130000), 46),
    ...make("leaf", Math.min(10, area / 110000), 30),
  ];

  return (context: CanvasRenderingContext2D, level: number, age: number) => {
    const { innerWidth: width, innerHeight: height } = window;
    for (const it of all) {
      const y = level + it.depth * height;
      if (y > height + 60) continue;
      context.save();
      context.translate(
        it.x * width + Math.sin(age * it.pace + it.angle) * it.sway,
        y + Math.cos(age * it.pace * 0.8 + it.angle) * it.sway * 0.6,
      );
      context.rotate(it.angle + it.turn * age);
      it.draw(context, it.size);
      context.restore();
    }
  };
};

/** Whole tomatoes that bob on the surface. */
const createSwimmers = (tomato: Sprite) => {
  const count = Math.max(2, Math.round(window.innerWidth / 260));
  const swimmers = Array.from({ length: count }, (_, index) => ({
    x: (index + between(0.25, 0.75)) / count,
    size: between(74, 118),
    shift: between(0, TURN),
  }));
  return (context: CanvasRenderingContext2D, level: number, age: number) => {
    for (const { x, size, shift } of swimmers) {
      const place = x * window.innerWidth + Math.sin(age + shift) * 14;
      context.save();
      context.translate(
        place,
        level +
          getWave(place, age, 0) -
          size * 0.12 +
          Math.sin(age * 3 + shift) * 5,
      );
      context.rotate(Math.sin(age * 2.2 + shift) * 0.35);
      tomato(context, size);
      context.restore();
    }
  };
};

/** Streaks that stay on the page and run down after the surface. */
const createStreaks = () => {
  const streaks = Array.from({ length: 16 }, () => ({
    x: Math.random(),
    y: between(0.12, 0.8),
    radius: between(5, 12),
    speed: between(120, 260),
    dryAt: between(0.7, 1.1),
    startedAt: null as number | null,
  }));
  return (context: CanvasRenderingContext2D, level: number, age: number) => {
    const { innerWidth: width, innerHeight: height } = window;
    if (age < DRAIN_AT) return;
    context.strokeStyle = JUICE;
    context.lineCap = "round";
    for (const streak of streaks) {
      const top = streak.y * height;
      if (level < top) continue;
      streak.startedAt ??= age;
      const time = age - streak.startedAt;
      const end = top + 30 + time * streak.speed;
      context.globalAlpha = clamp((streak.dryAt - time) * 2.5);
      context.lineWidth = streak.radius;
      context.beginPath();
      context.moveTo(streak.x * width, top + time * streak.speed * 0.45);
      context.lineTo(streak.x * width, end);
      context.stroke();
      // The drop at the end is a bit thicker than its trace.
      context.lineWidth = streak.radius * 1.3;
      context.beginPath();
      context.moveTo(streak.x * width, end - streak.radius);
      context.lineTo(streak.x * width, end);
      context.stroke();
    }
    context.globalAlpha = 1;
  };
};

/** Tomato juice pours over the whole window, stays for a moment and drains. */
export const createFlood = (tomato: Sprite): Actor[] => {
  const drawCurtain = createCurtain();
  const drawIngredients = createIngredients();
  const drawSwimmers = createSwimmers(tomato);
  const drawStreaks = createStreaks();

  return [
    {
      layer: "show",
      draw: (context, age) => {
        const { innerHeight: height } = window;
        const level = getLevel(age, height);
        drawStreaks(context, level, age);
        context.fillStyle = DEPTH;
        fillPool(context, level - 16, age * 0.8, 2);
        drawCurtain(context, age);
        drawSwimmers(context, level, age);

        const juice = context.createLinearGradient(0, level, 0, level + height);
        juice.addColorStop(0, SHINE);
        juice.addColorStop(0.035, JUICE);
        juice.addColorStop(1, DEPTH);
        context.fillStyle = juice;
        fillPool(context, level, age, 0);
        drawIngredients(context, level, age);
        return age < LIFETIME;
      },
    },
  ];
};
