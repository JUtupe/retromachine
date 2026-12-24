import { drawHead } from "../characters";
import { COLORS, clamp, type Painter } from "../painter";
import type { Random } from "../random";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const ROUND_SECONDS = 16;
const HIT_SECONDS = 0.28;
const EFFECT_SECONDS = 0.7;
const HEDGEHOG_CHANCE = 0.2;
const HEDGEHOG_PENALTY = 2;
/** As many scores as fit in the bar; I am always one of them. */
const MAX_SCORES = 6;

const HOLES = Array.from({ length: 9 }, (_, index) => ({
  x: 92 + (index % 3) * 108,
  y: 122 + Math.floor(index / 3) * 66,
}));

interface Animal {
  hole: number;
  isHedgehog: boolean;
  appearsAt: number;
  hidesAt: number;
  hitAt: number | null;
}

const planAnimals = (random: Random) => {
  const animals: Animal[] = [];
  const freeFrom = HOLES.map(() => 0);
  for (
    let at = 0.3;
    at < ROUND_SECONDS;
    at += Math.max(0.3, 0.72 - at * 0.026)
  ) {
    const free = HOLES.flatMap((_, hole) =>
      freeFrom[hole] < at ? [hole] : [],
    );
    if (free.length === 0) continue;
    const hole = random.pick(free);
    const hidesAt = at + Math.max(0.72, 1.25 - at * 0.032);
    freeFrom[hole] = hidesAt + 0.15;
    animals.push({
      hole,
      isHedgehog: random.chance(HEDGEHOG_CHANCE),
      appearsAt: at,
      hidesAt,
      hitAt: null,
    });
  }
  return animals;
};

/** Timed: hit the moles, spare the hedgehogs. */
export const createMoles: GameFactory = ({ players, me, random, pointer }) => {
  const animals = planAnimals(random);
  let effects: { x: number; y: number; text: string; at: number }[] = [];
  let hitAt = Number.NEGATIVE_INFINITY;

  const getHeight = (animal: Animal, time: number) => {
    if (animal.hitAt !== null) return 1 - (time - animal.hitAt) / HIT_SECONDS;
    const rising = (time - animal.appearsAt) * 7;
    const hiding = (animal.hidesAt - time) * 7;
    return Math.min(1, rising, hiding);
  };

  const isUnderHammer = ({ hole }: Animal) => {
    const { x, y } = HOLES[hole];
    return (
      Math.abs(pointer.x - x) < 32 && pointer.y > y - 48 && pointer.y < y + 16
    );
  };

  const hit = (player: StagePlayer, time: number) => {
    hitAt = time;
    const animal = animals.find(
      (item) =>
        item.hitAt === null &&
        item.appearsAt <= time &&
        item.hidesAt > time &&
        isUnderHammer(item),
    );
    if (!animal) return;
    animal.hitAt = time;
    const points = animal.isHedgehog ? -HEDGEHOG_PENALTY : 1;
    player.score = Math.max(0, player.score + points);
    const { x, y } = HOLES[animal.hole];
    effects.push({
      x,
      y: y - 46,
      text: animal.isHedgehog ? `−${HEDGEHOG_PENALTY}` : "+1",
      at: time,
    });
  };

  const drawMole = (painter: Painter, x: number, y: number, isHit: boolean) => {
    painter.roundBox(x - 19, y - 14, 38, 60, [19, 19, 0, 0], "#5a4436");
    painter.ellipse(x, y + 6, 11, 8, "#7a6050");
    painter.circle(x, y + 1, 5, "#e58a8a");
    for (const eye of [x - 8, x + 8]) {
      if (isHit) {
        painter.line([eye - 3, y - 7], [eye + 3, y - 1], 2, COLORS.cream);
        painter.line([eye + 3, y - 7], [eye - 3, y - 1], 2, COLORS.cream);
      } else {
        painter.circle(eye, y - 4, 2.6, COLORS.cream);
      }
    }
  };

  const drawHedgehog = (painter: Painter, x: number, y: number) => {
    for (let spike = 0; spike < 9; spike++) {
      const angle = Math.PI + ((spike + 0.5) / 9) * Math.PI;
      const at = (turn: number, radiusX: number, radiusY: number) =>
        [
          x + Math.cos(angle + turn) * radiusX,
          y + 8 + Math.sin(angle + turn) * radiusY,
        ] as const;
      painter.polygon(
        [at(0, 30, 32), at(-0.2, 18, 18), at(0.2, 18, 18)],
        COLORS.mustard,
      );
    }
    painter.roundBox(x - 19, y - 10, 38, 56, [19, 19, 0, 0], COLORS.walnut);
    painter.ellipse(x, y + 8, 13, 11, "#e8c79a");
    painter.circle(x, y + 5, 3.4, COLORS.ink);
    painter.circle(x - 6, y - 1, 2.2, COLORS.ink);
    painter.circle(x + 6, y - 1, 2.2, COLORS.ink);
  };

  const drawAnimal = (painter: Painter, animal: Animal, time: number) => {
    const { x, y } = HOLES[animal.hole];
    const top = y + 6 - clamp(getHeight(animal, time)) * 30;
    painter.isolated(() => {
      const { context } = painter;
      context.beginPath();
      context.rect(x - 46, y - 70, 92, 75);
      context.ellipse(x, y + 4, 30, 9, 0, 0, Math.PI);
      context.clip();
      if (animal.isHedgehog) drawHedgehog(painter, x, top);
      else drawMole(painter, x, top, animal.hitAt !== null);
    });
  };

  const drawScores = (painter: Painter) => {
    const byScore = [...players].sort(
      (a, b) => Number(b.isMe) - Number(a.isMe) || b.score - a.score,
    );
    const visible = new Set(byScore.slice(0, MAX_SCORES));
    [...players]
      .filter((player) => visible.has(player))
      .forEach((player, index) => {
        const x = (index < 3 ? 20 : 246) + (index % 3) * 53;
        drawHead(painter, player, x, 23, 13);
        painter.text(Math.round(player.score), x + 19, 24, {
          size: 16,
          color: COLORS.cream,
          align: "left",
        });
      });
  };

  const drawHammer = (painter: Painter, time: number) => {
    const swing = clamp(1 - (time - hitAt) * 7);
    painter.isolated(() => {
      painter.context.translate(pointer.x + 22, pointer.y + 14);
      painter.context.rotate(-0.35 - swing * 0.95);
      painter.line([0, 0], [0, -34], 6, COLORS.walnut);
      painter.roundBox(-19, -50, 38, 22, 6, COLORS.tangerine);
      painter.roundBox(-19, -50, 8, 22, [6, 0, 0, 6], COLORS.rust);
      painter.roundBox(11, -50, 8, 22, [0, 6, 6, 0], COLORS.rust);
    });
  };

  return {
    onPress: (time) => {
      if (isPlaying(me)) hit(me, time);
    },
    update: (_step, time) => {
      effects = effects.filter(({ at }) => time - at < EFFECT_SECONDS);
      if (isPlaying(me) && time >= ROUND_SECONDS) leaveGame(me, "finished");
    },
    draw: (painter, time) => {
      painter.box(0, 0, 400, 300, COLORS.grass);
      for (let row = 0; row < 7; row++) {
        const color = row % 2 ? COLORS.grassDark : "#98b873";
        painter.box(0, 62 + row * 34, 400, 34, color);
      }
      painter.box(0, 0, 400, 46, COLORS.forest);
      drawScores(painter);

      const visible = animals.filter(
        (animal) => animal.appearsAt <= time && getHeight(animal, time) > 0,
      );
      HOLES.forEach(({ x, y }, hole) => {
        painter.ellipse(x, y + 6, 38, 13, "#6d4a2c");
        painter.ellipse(x, y + 4, 30, 9, COLORS.display);
        const animal = visible.find((item) => item.hole === hole);
        if (animal) drawAnimal(painter, animal, time);
        painter.ellipse(x, y + 14, 34, 6, "#7d5836");
      });

      for (const { x, y, text, at } of effects) {
        const age = time - at;
        painter.isolated(() => {
          painter.context.globalAlpha = clamp(1.4 - age * 2);
          painter.text(text, x, y - age * 30, {
            size: 24,
            color: text === "+1" ? COLORS.cream : COLORS.tangerine,
            weight: 800,
            outline: COLORS.ink,
          });
        });
      }
      if (me) drawHammer(painter, time);
      painter.roundBox(178, 8, 44, 30, 8, COLORS.display);
      painter.text(Math.max(0, Math.ceil(ROUND_SECONDS - time)), 200, 24, {
        size: 18,
        color: COLORS.amber,
      });
    },
  };
};
