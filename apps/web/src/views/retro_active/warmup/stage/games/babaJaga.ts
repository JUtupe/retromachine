import { i18n } from "@/i18n";
import { drawCharacter } from "../characters";
import { COLORS, type Painter } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const START_X = 34;
const FINISH_X = 302;
/** Percent of the way per second. */
const WALK_SPEED = 20;
const RETREAT_SPEED = 160;
const LOOK_SECONDS = 1.25;
/** How long after she turns around moving is still forgiven. */
const REACTION_SECONDS = 0.3;
const FIRST_LANE_Y = 152;
const LAST_LANE_Y = 272;

/** Race: walk while she counts, freeze while she looks. */
export const createBabaJaga: GameFactory = ({
  players,
  me,
  random,
  pointer,
}) => {
  // My lane is the closest one, so nobody covers me.
  const lanes = [...players].sort((a, b) => Number(a.isMe) - Number(b.isMe));
  const laneGap = Math.min(
    24,
    (LAST_LANE_Y - FIRST_LANE_Y) / Math.max(1, lanes.length - 1),
  );
  const scale = lanes.length > 8 ? 0.72 : 0.92;

  let isLooking = false;
  let phaseStart = 0;
  let countLength = 2.2;
  let isCaught = false;

  const followSong = (time: number) => {
    while (time >= phaseStart + (isLooking ? LOOK_SECONDS : countLength)) {
      phaseStart += isLooking ? LOOK_SECONDS : countLength;
      isLooking = !isLooking;
      if (!isLooking) countLength = random.between(1, 2.7);
    }
  };

  const walk = (player: StagePlayer, step: number, time: number) => {
    if (isCaught) {
      player.score = Math.max(0, player.score - RETREAT_SPEED * step);
      isCaught = player.score > 0;
      return;
    }
    if (!pointer.isDown) return;
    if (isLooking && time - phaseStart > REACTION_SECONDS) {
      isCaught = true;
      return;
    }
    player.score = Math.min(100, player.score + WALK_SPEED * step);
    if (player.score >= 100) leaveGame(player, "finished");
  };

  const drawForest = (painter: Painter) => {
    painter.box(0, 0, 400, 300, COLORS.forest);
    for (let tree = 0; tree < 11; tree++) {
      const x = tree * 42 - 8;
      const height = 54 + ((tree * 37) % 30);
      painter.polygon(
        [
          [x - 26, 130],
          [x + 26, 130],
          [x, 130 - height],
        ],
        tree % 2 ? COLORS.pine : "#2f6d5f",
      );
    }
    painter.box(0, 122, 400, 178, COLORS.grass);
    for (let lane = 1; lane < 8; lane += 2) {
      painter.box(0, 134 + lane * 21, 400, 21, COLORS.grassDark);
    }
  };

  const drawFinish = (painter: Painter) => {
    if (isLooking) {
      painter.isolated(() => {
        painter.context.globalAlpha = 0.28;
        painter.polygon(
          [
            [338, 150],
            [0, 120],
            [0, 300],
            [320, 300],
          ],
          COLORS.amber,
        );
      });
    }
    for (let y = 128; y < 300; y += 12) {
      const color = Math.floor(y / 12) % 2 ? COLORS.cream : COLORS.tangerine;
      painter.box(308, y, 5, 12, color);
    }
  };

  const drawFace = (painter: Painter) => {
    painter.circle(0, -64, 17, "#e8b98a");
    painter.context.beginPath();
    painter.context.arc(0, -66, 18, Math.PI * 0.92, Math.PI * 2.08);
    painter.context.closePath();
    painter.context.fillStyle = COLORS.tangerine;
    painter.context.fill();
    for (const x of [-8, 4]) {
      painter.circle(x, -64, 5.4, COLORS.white);
      painter.circle(x - 2, -63.5, 2.4, COLORS.ink);
    }
    painter.polygon(
      [
        [-5, -60],
        [1, -58],
        [-17, -52],
      ],
      "#c98a5c",
    );
    painter.line([-13, -73], [-4, -70], 2.4, COLORS.ink);
    painter.line([9, -73], [1, -70], 2.4, COLORS.ink);
  };

  const drawBackOfHead = (painter: Painter) => {
    painter.circle(0, -65, 18, COLORS.tangerine);
    painter.polygon(
      [
        [-7, -52],
        [7, -52],
        [0, -34],
      ],
      COLORS.rust,
    );
    for (const [x, y] of [
      [-7, -70],
      [6, -73],
      [8, -60],
      [-4, -60],
    ]) {
      painter.circle(x, y, 2, COLORS.amber);
    }
  };

  const drawWitch = (painter: Painter) => {
    painter.isolated(() => {
      painter.context.translate(352, 262);
      painter.context.scale(1.32, 1.32);
      painter.line([20, -2], [26, -88], 4, COLORS.walnut);
      painter.polygon(
        [
          [16, 0],
          [30, 0],
          [25, -22],
          [19, -22],
        ],
        COLORS.mustard,
      );
      painter.polygon(
        [
          [-20, 0],
          [20, 0],
          [10, -50],
          [-10, -50],
        ],
        "#8a4a62",
      );
      if (isLooking) drawFace(painter);
      else drawBackOfHead(painter);
    });
  };

  const drawSong = (painter: Painter, time: number) => {
    const progress = (time - phaseStart) / countLength;
    const counting =
      progress < 0.34 ? "count1" : progress < 0.67 ? "count2" : "count3";
    const text = i18n.t(
      `warmup:stage.babaJaga.${isLooking ? "looking" : counting}`,
    );
    painter.text(text, 166, 48, {
      size: isLooking ? 30 : 26,
      color: isLooking ? COLORS.amber : COLORS.cream,
      weight: 800,
      outline: COLORS.pine,
    });
  };

  return {
    update: (step, time) => {
      followSong(time);
      if (isPlaying(me)) walk(me, step, time);
    },
    draw: (painter, time) => {
      drawForest(painter);
      drawFinish(painter);
      lanes.forEach((player, lane) => {
        const isRetreating = player.pace < -20;
        const x = START_X + (player.score / 100) * (FINISH_X - START_X);
        drawCharacter(painter, player, x, FIRST_LANE_Y + 8 + lane * laneGap, {
          scale,
          isRunning: player.isMoving && !isRetreating,
          lean: isRetreating ? -0.5 : 0,
          isFaded: player.state === "out",
        });
      });
      drawWitch(painter);
      drawSong(painter, time);
    },
  };
};
