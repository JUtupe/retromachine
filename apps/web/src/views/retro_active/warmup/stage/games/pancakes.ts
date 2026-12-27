import { i18n } from "@/i18n";
import { drawClock, drawHead, fitHead, spread } from "../characters";
import { COLORS, type Painter } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const ROUND_SECONDS = 16;
const PANCAKE_HEIGHT = 13;
const PLATE = { x: 146, y: 258 };
const FULL_WIDTH = 96;
/** Even a clumsy cook keeps something to aim at. */
const MIN_WIDTH = 24;
/** A drop this close counts as perfect and makes the pancake grow back. */
const PERFECT_OFFSET = 5;
const PERFECT_BONUS = 4;
const MIN_OVERLAP = 6;
const PAN = { y: 58, left: 48, right: 244, speed: 140, speedUp: 9 };
const GRAVITY = 1900;
/** Layers visible above the plate before the camera follows the tower. */
const VISIBLE_LAYERS = 9;

interface Pancake {
  x: number;
  width: number;
}
interface FallingPancake extends Pancake {
  y: number;
  speed: number;
}
interface Scrap extends FallingPancake {
  drift: number;
}

const drawPancake = (
  painter: Painter,
  { x, width }: Pancake,
  y: number,
  height = PANCAKE_HEIGHT,
) => {
  const left = x - width / 2;
  painter.roundBox(left, y, width, height - 1, (height - 1) / 2, "#b06f2c");
  painter.roundBox(left, y, width, height * 0.62, height * 0.31, "#e9b45f");
};

/** Timed: drop pancakes one on another; what sticks out is cut off. */
export const createPancakes: GameFactory = ({ me, others, random }) => {
  const tower: Pancake[] = [];
  let next: Pancake = { x: PAN.left, width: FULL_WIDTH };
  let direction = 1;
  let falling: FallingPancake | null = null;
  let scraps: Scrap[] = [];
  let camera = 0;
  let praiseFor = 0;

  const getTowerTop = () => PLATE.y - (tower.length + 1) * PANCAKE_HEIGHT;

  const movePan = (step: number) => {
    next.x += direction * (PAN.speed + tower.length * PAN.speedUp) * step;
    if (next.x > PAN.right) direction = -1;
    if (next.x < PAN.left) direction = 1;
  };

  /** Cuts off what sticks out; false when the pancake missed the tower. */
  const land = (pancake: FallingPancake): boolean => {
    const base = tower.at(-1) ?? { x: PLATE.x, width: FULL_WIDTH };
    const left = Math.max(
      pancake.x - pancake.width / 2,
      base.x - base.width / 2,
    );
    const right = Math.min(
      pancake.x + pancake.width / 2,
      base.x + base.width / 2,
    );
    const drift = Math.sign(pancake.x - base.x) || 1;
    const overlap = right - left;
    const cut = pancake.width - overlap;

    if (overlap < MIN_OVERLAP) {
      scraps.push({ ...pancake, speed: 40, drift });
      return false;
    }
    if (cut < PERFECT_OFFSET) {
      const width = Math.min(FULL_WIDTH, pancake.width + PERFECT_BONUS);
      tower.push({ x: base.x, width });
      praiseFor = 0.6;
      return true;
    }
    scraps.push({
      x: drift > 0 ? right + cut / 2 : left - cut / 2,
      width: cut,
      y: pancake.y,
      speed: 0,
      drift,
    });
    tower.push({ x: (left + right) / 2, width: Math.max(MIN_WIDTH, overlap) });
    return true;
  };

  const fall = (player: StagePlayer, pancake: FallingPancake, step: number) => {
    pancake.speed += GRAVITY * step;
    pancake.y += pancake.speed * step;
    if (pancake.y < getTowerTop() + camera) return;

    if (land(pancake)) player.score = tower.length;
    falling = null;
    const startsLeft = random.chance(0.5);
    direction = startsLeft ? 1 : -1;
    next = {
      x: startsLeft ? PAN.left : PAN.right,
      width: tower.at(-1)?.width ?? FULL_WIDTH,
    };
  };

  const drawKitchen = (painter: Painter) => {
    painter.box(0, 0, 400, 300, "#f3c9a8");
    for (let row = 0; row < 8; row++) {
      for (let x = (row % 2) * 30; x < 400; x += 60) {
        painter.box(x, row * 30, 30, 30, "#f0bf9a");
      }
    }
    painter.box(0, 268, 400, 32, COLORS.teal);
    painter.box(0, 268, 400, 5, "#1f6354");
  };

  const drawPan = (painter: Painter) => {
    drawPancake(painter, next, PAN.y);
    const { x, width } = next;
    painter.roundBox(
      x - width / 2 - 6,
      PAN.y + 12,
      width + 12,
      5,
      2.5,
      COLORS.ink,
    );
    painter.line(
      [x + width / 2 + 4, PAN.y + 14],
      [x + width / 2 + 44, PAN.y + 6],
      6,
      COLORS.ink,
    );
  };

  const drawMyTower = (painter: Painter, player: StagePlayer) => {
    painter.ellipse(PLATE.x, PLATE.y + 4 + camera, 76, 8, COLORS.white);
    painter.ellipse(PLATE.x, PLATE.y + 2 + camera, 60, 4, "#e4e0d6");
    tower.forEach((pancake, layer) => {
      drawPancake(
        painter,
        pancake,
        PLATE.y - (layer + 1) * PANCAKE_HEIGHT + camera,
      );
    });
    const top = tower.at(-1);
    if (top) {
      const butterY = PLATE.y - tower.length * PANCAKE_HEIGHT + camera - 5;
      painter.roundBox(top.x - 7, butterY, 14, 7, 2, COLORS.amber);
    }
    for (const scrap of scraps) drawPancake(painter, scrap, scrap.y);
    if (falling) drawPancake(painter, falling, falling.y);
    else if (player.state === "playing") drawPan(painter);

    if (praiseFor > 0) {
      const praise = i18n.t("warmup:stage.perfect");
      painter.text(praise, PLATE.x, getTowerTop() + camera - 8, {
        size: 18,
        color: COLORS.tangerine,
        weight: 800,
        outline: COLORS.cream,
      });
    }
    painter.roundBox(12, 10, 60, 28, 8, COLORS.display);
    painter.text(tower.length, 42, 25, { size: 19, color: COLORS.amber });
  };

  const drawRivals = (painter: Painter) => {
    if (others.length === 0) return;
    const { spacing, at } = spread(others.length, {
      center: me ? 334 : 200,
      width: me ? 96 : 320,
      gap: me ? 21 : 34,
    });
    const width = Math.min(16, spacing * 0.76);
    const tallest = Math.max(...others.map(({ score }) => score));
    const layerHeight = Math.min(6.5, 190 / Math.max(1, tallest));

    if (me) {
      painter.roundBox(
        276,
        40,
        116,
        228,
        [10, 10, 0, 0],
        "rgba(255, 253, 246, 0.55)",
      );
    }
    others.forEach((player, index) => {
      const x = at(index);
      const layers = Math.round(player.score);
      painter.ellipse(x, 266, width * 0.56, 3, COLORS.white);
      for (let layer = 0; layer < layers; layer++) {
        const y = 258 - layer * layerHeight;
        drawPancake(painter, { x, width }, y, layerHeight + 0.5);
      }
      const { radius, lift } = fitHead(index, spacing, 9);
      const headY = 254 - (layers - 1) * layerHeight - radius;
      drawHead(painter, player, x, headY - lift, radius);
    });
  };

  return {
    onPress: () => {
      if (isPlaying(me)) falling ??= { ...next, y: PAN.y, speed: 0 };
    },
    update: (step, time) => {
      if (isPlaying(me)) {
        if (falling) fall(me, falling, step);
        else movePan(step);
        if (time >= ROUND_SECONDS) leaveGame(me, "finished");
      }
      praiseFor = Math.max(0, praiseFor - step);
      const hidden = Math.max(0, tower.length + 1 - VISIBLE_LAYERS);
      const target = hidden * PANCAKE_HEIGHT;
      camera += (target - camera) * Math.min(1, step * 6);
      for (const scrap of scraps) {
        scrap.speed += 700 * step;
        scrap.y += scrap.speed * step;
        scrap.x += scrap.drift * 50 * step;
      }
      scraps = scraps.filter(({ y }) => y < 330);
    },
    draw: (painter, time) => {
      drawKitchen(painter);
      if (me) drawMyTower(painter, me);
      drawRivals(painter);
      drawClock(painter, ROUND_SECONDS - time);
    },
  };
};
