import { COLORS, clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { type Actor, between, pick } from "../actor";
import type { Burst } from "../particles";
import { smooth } from "./sprite";

const LIFETIME = 5;
const FADE_SECONDS = 0.5;
const LIGHTS = ["#ffd36e", "#ff8f6b", "#7fe0cb", "#ff9fc0", "#fff3d6"];
/** Seconds from the start, in time with the music. */
const SALVOS = [0.55, 1.55, 2.55];
const ROW_COUNT = 11;
const TILE_COUNT = 22;

const getPresence = (age: number) =>
  smooth(age / FADE_SECONDS) * smooth((LIFETIME - age) / FADE_SECONDS);

/** The room goes dim and spots of light travel round it. */
const createLights = (): Actor => {
  const spots = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: between(16, 44),
    speed: between(0.07, 0.16),
    tilt: between(-0.5, 0.5),
    color: pick(LIGHTS),
  }));
  return {
    // Under the confetti.
    layer: "stain",
    draw: (context, age) => {
      const { innerWidth: width, innerHeight: height } = window;
      const presence = getPresence(age);
      context.globalAlpha = presence * 0.45;
      context.fillStyle = COLORS.display;
      context.fillRect(0, 0, width, height);
      for (const { x, y, size, speed, tilt, color } of spots) {
        const place = ((x + age * speed) % 1.2) - 0.1;
        context.save();
        context.globalAlpha = presence * 0.55;
        context.fillStyle = color;
        context.translate(place * width, y * height);
        context.rotate(tilt);
        context.beginPath();
        context.ellipse(0, 0, size * 1.35, size, 0, 0, TURN);
        context.fill();
        context.restore();
      }
      return age < LIFETIME;
    },
  };
};

const createBall = (): Actor => {
  const tiles = Array.from({ length: ROW_COUNT * TILE_COUNT }, () => ({
    shine: Math.random(),
    color: pick(LIGHTS),
  }));

  const drawTiles = (
    context: CanvasRenderingContext2D,
    radius: number,
    age: number,
  ) => {
    for (let row = 0; row < ROW_COUNT; row++) {
      const latitude = ((row + 0.5) / ROW_COUNT - 0.5) * Math.PI;
      const ring = Math.cos(latitude) * radius;
      const tileHeight = (ring / radius) * ((radius * Math.PI) / ROW_COUNT);
      for (let column = 0; column < TILE_COUNT; column++) {
        const longitude = ((column / TILE_COUNT) * TURN + age * 0.9) % TURN;
        const depth = Math.cos(longitude);
        if (depth <= 0) continue;
        const { shine, color } = tiles[row * TILE_COUNT + column];
        const isLit = Math.sin(age * 2.4 + shine * TURN) > 0.72;
        const tileWidth = ((ring * TURN) / TILE_COUNT) * depth;
        const light = clamp(0.35 + depth * 0.4 + shine * 0.25);
        context.fillStyle = isLit
          ? color
          : `rgb(${Math.round(120 + light * 110)} ${Math.round(118 + light * 112)} ${Math.round(125 + light * 118)})`;
        context.fillRect(
          Math.sin(longitude) * ring - tileWidth * 0.45,
          Math.sin(latitude) * radius - tileHeight * 0.45,
          tileWidth * 0.9,
          tileHeight * 0.9,
        );
      }
    }
  };

  return {
    layer: "show",
    draw: (context, age) => {
      const { innerWidth: width, innerHeight: height } = window;
      const radius = clamp(Math.min(width, height) * 0.13, 48, 110);
      const drop = 1 - Math.exp(-age * 4) * Math.cos(age * 7);
      const lift = smooth((age - LIFETIME + 0.7) / 0.7);
      const y = -radius * 1.5 + (height * 0.24 + radius * 1.5) * (drop - lift);
      context.translate(width / 2 + Math.sin(age * 1.6) * 6, y);
      context.strokeStyle = COLORS.metal;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(0, -height);
      context.lineTo(0, -radius);
      context.stroke();
      context.fillStyle = COLORS.metal;
      context.fillRect(
        -radius * 0.16,
        -radius * 1.12,
        radius * 0.32,
        radius * 0.2,
      );
      context.fillStyle = "#4b4650";
      context.beginPath();
      context.arc(0, 0, radius, 0, TURN);
      context.fill();
      drawTiles(context, radius, age);
      return age < LIFETIME;
    },
  };
};

/** Confetti from both bottom corners, a few times. */
const createCannons = (fire: (burst: Burst) => void): Actor => {
  const waiting = [...SALVOS];
  return {
    layer: "stain",
    draw: (_, age) => {
      if (age < waiting[0]) return true;
      waiting.shift();
      for (const side of [0, 1]) {
        fire({
          from: { x: side * window.innerWidth, y: window.innerHeight },
          count: 90,
          shape: "paper",
          colors: LIGHTS,
          direction: -Math.PI / 2 + (side ? -0.45 : 0.45),
          spread: 0.3,
          speed: 1500,
          gravity: 620,
          drag: 1.5,
          size: [8, 15],
          lifetime: [2, 3.2],
        });
      }
      return waiting.length > 0;
    },
  };
};

/** The light goes down, a mirror ball comes from the ceiling. */
export const createDisco = (fire: (burst: Burst) => void): Actor[] => [
  createLights(),
  createCannons(fire),
  createBall(),
];
