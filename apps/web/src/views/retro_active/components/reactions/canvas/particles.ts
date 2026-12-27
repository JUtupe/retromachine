import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import type { Point } from "../geometry";
import { type Actor, between, pick } from "./actor";

type Range = readonly [min: number, max: number];

export interface Burst {
  from: Point;
  count: number;
  shape: "drop" | "petal" | "paper";
  colors: readonly string[];
  /** Radians: 0 is to the right, -PI / 2 up. */
  direction: number;
  spread: number;
  /** Pixels per second; the fastest ones have all of it. */
  speed: number;
  gravity: number;
  /** How fast the air stops them. */
  drag?: number;
  size: Range;
  /** Seconds. */
  lifetime: Range;
}

const drawShape = (
  context: CanvasRenderingContext2D,
  shape: Burst["shape"],
  size: number,
  flutter: number,
) => {
  if (shape === "paper") {
    context.scale(1, Math.cos(flutter));
    context.fillRect(-size / 2, -size * 0.32, size, size * 0.64);
    return;
  }
  context.beginPath();
  if (shape === "petal") {
    context.scale(1, 0.55 + 0.4 * Math.cos(flutter));
    context.ellipse(0, 0, size, size * 0.7, 0, 0, TURN);
  } else {
    context.arc(0, 0, size, 0, TURN);
  }
  context.fill();
};

export const createParticles = (burst: Burst): Actor[] =>
  Array.from({ length: burst.count }, () => {
    const direction = burst.direction + between(-burst.spread, burst.spread);
    const speed = between(burst.speed * 0.35, burst.speed);
    const position = { ...burst.from };
    const velocity = {
      x: Math.cos(direction) * speed,
      y: Math.sin(direction) * speed,
    };
    const color = pick(burst.colors);
    const size = between(...burst.size);
    const lifetime = between(...burst.lifetime);
    const spin = between(-9, 9);
    const flutter = between(4, 11);
    const startAngle = between(0, TURN);

    return {
      layer: burst.shape === "paper" ? "air" : "thing",
      draw: (context, age, step) => {
        const slowdown = Math.exp(-(burst.drag ?? 0) * step);
        velocity.x *= slowdown;
        velocity.y = (velocity.y + burst.gravity * step) * slowdown;
        position.x += velocity.x * step;
        position.y += velocity.y * step;

        const left = lifetime - age;
        const shrink = burst.shape === "drop" ? clamp(left * 3, 0.3) : 1;
        context.globalAlpha = clamp(left * 2.5);
        context.fillStyle = color;
        context.translate(position.x, position.y);
        context.rotate(startAngle + spin * age);
        drawShape(context, burst.shape, size * shrink, age * flutter);
        return left > 0 && position.y < window.innerHeight + 20;
      },
    };
  });
