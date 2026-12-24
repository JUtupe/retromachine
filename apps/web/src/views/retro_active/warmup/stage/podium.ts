import { getWinnerText, rankPlayers } from "../warmupResults";
import { drawCharacter, drawHead, spread } from "./characters";
import { COLORS, clamp, type Painter, STAGE_WIDTH, TURN } from "./painter";
import type { StagePlayer } from "./types";

const STEPS = [
  { x: 200, height: 92, color: COLORS.amber },
  { x: 112, height: 62, color: COLORS.cream },
  { x: 288, height: 50, color: COLORS.cream },
] as const;
const FLOOR_Y = 258;
/** Up to this many people below the podium also get their score written. */
const MAX_LABELLED = 3;

const CONFETTI = Array.from({ length: 46 }, (_, index) => ({
  x: (index * 97) % STAGE_WIDTH,
  y: -((index * 53) % 160),
  speed: 60 + ((index * 31) % 70),
  color: [COLORS.mustard, COLORS.tangerine, COLORS.mint, COLORS.cream][
    index % 4
  ],
}));

export const createPodium = (
  players: StagePlayer[],
  formatResult: (player: StagePlayer) => string,
  isCalm: boolean,
) => {
  const ranked = rankPlayers(players);
  const title = getWinnerText(ranked);
  const [onPodium, below] = [
    ranked.slice(0, STEPS.length),
    ranked.slice(STEPS.length),
  ];

  const drawStep = (painter: Painter, index: number, age: number) => {
    const player = onPodium[index];
    const { x, height, color } = STEPS[index];
    const rise = isCalm ? 1 : clamp(age * 2.4 - (2 - index) * 0.5);
    const y = FLOOR_Y - height * rise;
    painter.roundBox(x - 42, y, 84, height * rise + 4, [8, 8, 0, 0], color);
    if (rise > 0.9) {
      painter.text(player.place, x, y + 18, {
        size: 22,
        color: COLORS.ink,
        weight: 800,
      });
      painter.text(formatResult(player), x, y + 36, {
        size: 11.5,
        color: COLORS.ink,
        weight: 500,
      });
    }
    const bounce = player.place === 1 && !isCalm;
    drawCharacter(painter, player, x, y, {
      scale: index === 0 ? 1.3 : 1.05,
      height: bounce ? Math.abs(Math.sin(age * 5)) * 12 : 0,
      hasMarker: false,
    });
  };

  const drawBelow = (painter: Painter) => {
    painter.box(0, FLOOR_Y, 400, 42, COLORS.display);
    const hasScores = below.length <= MAX_LABELLED;
    const { at, spacing } = spread(below.length, {
      center: hasScores ? 160 : 192,
      width: hasScores ? 256 : 340,
      gap: 128,
    });
    below.forEach((player, index) => {
      const x = at(index);
      const radius = Math.min(11, spacing * 0.28);
      drawHead(painter, player, x, 279, radius);
      const label = hasScores
        ? `${player.place}. ${formatResult(player)}`
        : `${player.place}.`;
      painter.text(label, x + radius + 4, 280, {
        size: 11,
        color: COLORS.cream,
        weight: 500,
        align: "left",
      });
    });
  };

  const drawConfetti = (painter: Painter, age: number) => {
    for (const { x, y, speed, color } of CONFETTI) {
      const fallen = y + speed * age;
      painter.isolated(() => {
        painter.context.translate(x + Math.sin(fallen / 22) * 7, fallen);
        painter.context.rotate(x + fallen / 30);
        painter.box(-3, -2, 6, 4, color);
      });
    }
  };

  /** `age` is the time since the podium showed up, in seconds. */
  return {
    draw: (painter: Painter, age: number) => {
      painter.box(0, 0, 400, 300, COLORS.forest);
      painter.isolated(() => {
        painter.context.globalAlpha = 0.5;
        [COLORS.tangerine, COLORS.mustard, COLORS.teal].forEach(
          (color, stripe) => {
            painter.context.beginPath();
            painter.context.arc(200, 300, 232 - stripe * 30, TURN / 2, TURN);
            painter.context.lineWidth = 30;
            painter.context.strokeStyle = color;
            painter.context.stroke();
          },
        );
      });
      for (let index = onPodium.length - 1; index >= 0; index--) {
        drawStep(painter, index, age);
      }
      drawBelow(painter);
      if (!isCalm) drawConfetti(painter, age);
      painter.text(title, 200, 34, {
        size: 30,
        color: COLORS.cream,
        weight: 800,
        outline: COLORS.pine,
      });
    },
  };
};
