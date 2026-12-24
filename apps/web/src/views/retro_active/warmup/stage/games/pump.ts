import { drawBang, drawCharacter, spread } from "../characters";
import { COLORS, clamp, type Painter, STAGE_WIDTH, TURN } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

/** Full strokes of the handle it takes to pop the balloon. */
const STROKES_TO_POP = 24;
/** Stage units the pointer travels in one stroke. */
const STROKE_LENGTH = 58;
const MAX_PER_ROW = 6;

/** Race: move the handle up and down until your balloon pops. */
export const createPump: GameFactory = ({ me, others }) => {
  let handle = 0;
  let hasPumped = false;
  let poppedAt: number | null = null;

  const push = (distance: number) => {
    if (!isPlaying(me)) return;
    const previous = handle;
    handle = clamp(handle + distance);
    if (handle <= previous) return;
    hasPumped = true;
    me.score = Math.min(
      100,
      me.score + ((handle - previous) / STROKES_TO_POP) * 100,
    );
    if (me.score >= 100) leaveGame(me, "finished");
  };

  const rowCount = Math.ceil(others.length / MAX_PER_ROW);

  const drawBackground = (painter: Painter) => {
    painter.box(0, 0, 400, 300, COLORS.mint);
    painter.circle(345, 40, 18, COLORS.amber);
    painter.ellipse(200, 190, 330, 62 + Math.max(1, rowCount) * 34, "#5fa892");
    painter.box(0, 232, 400, 68, COLORS.sand);
    painter.ellipse(200, 234, 260, 12, COLORS.sand);
  };

  const drawRival = (
    painter: Painter,
    player: StagePlayer,
    x: number,
    y: number,
    size: number,
    now: number,
  ) => {
    const balloonX = x + 22 * size;
    const radius = (5 + player.score * 0.17) * size;
    if (player.state === "finished") {
      drawBang(painter, balloonX, y - 26 * size, 14 * size, player.color, 0.2);
    } else {
      painter.line([balloonX, y], [balloonX, y - 4], 1.2, COLORS.ink);
      painter.ellipse(
        balloonX,
        y - 5 * size - radius,
        radius,
        radius * 1.12,
        player.color,
      );
    }
    drawCharacter(painter, player, x, y, {
      scale: 0.74 * size,
      squash: player.isMoving ? 0.12 + 0.12 * Math.sin(now * 14) : 0,
      isFaded: player.state === "out",
    });
  };

  const drawRivals = (painter: Painter, now: number) => {
    for (let row = 0; row < rowCount; row++) {
      const people = others.slice(row * MAX_PER_ROW, (row + 1) * MAX_PER_ROW);
      const { spacing, at } = spread(people.length, {
        center: STAGE_WIDTH / 2 - 8,
        width: 320,
        gap: 72,
      });
      const y = 114 - (rowCount - 1 - row) * 34;
      people.forEach((player, index) => {
        drawRival(
          painter,
          player,
          at(index),
          y,
          Math.min(1, spacing / 66),
          now,
        );
      });
    }
  };

  const drawMyBalloon = (
    painter: Painter,
    player: StagePlayer,
    now: number,
  ) => {
    if (player.state === "finished") {
      poppedAt ??= now;
      drawBang(painter, 284, 190, 46, COLORS.tangerine, now - poppedAt);
      return;
    }
    const fill = player.score / 100;
    const radius = 17 + fill * 56;
    const wobble = fill > 0.7 ? Math.sin(now * 46) * (fill - 0.7) * 7 : 0;
    painter.polygon(
      [
        [278, 264],
        [290, 264],
        [284, 254],
      ],
      COLORS.tangerine,
    );
    painter.ellipse(
      284 + wobble,
      256 - radius * 1.12,
      radius,
      radius * 1.12,
      COLORS.tangerine,
    );
    painter.isolated(() => {
      painter.context.globalAlpha = 0.5;
      painter.ellipse(
        284 + wobble - radius * 0.36,
        256 - radius * 1.55,
        radius * 0.16,
        radius * 0.26,
        COLORS.white,
      );
    });
  };

  const drawMe = (painter: Painter, player: StagePlayer, now: number) => {
    const handleY = 132 + handle * 56;
    painter.path(6, COLORS.ink, () => {
      painter.context.moveTo(140, 256);
      painter.context.bezierCurveTo(190, 282, 240, 276, 284, 262);
    });
    drawMyBalloon(painter, player, now);

    drawCharacter(painter, player, 66, 270, {
      scale: 2,
      squash: handle * 0.1,
    });
    painter.line([82, 226], [104, handleY + 4], 7, player.color);
    painter.roundBox(98, 258, 60, 12, 4, COLORS.ink);
    painter.roundBox(115, 196, 26, 64, 5, "#3f6480");
    painter.box(115, 206, 26, 6, "#5f86a4");
    painter.line([128, handleY], [128, 198], 6, COLORS.metal);
    painter.roundBox(98, handleY - 5, 60, 11, 5.5, COLORS.ink);

    if (hasPumped) return;
    const offset = Math.sin(now * TURN) * 5;
    painter.polygon(
      [
        [178, 148 - offset],
        [190, 148 - offset],
        [184, 136 - offset],
      ],
      COLORS.ink,
    );
    painter.polygon(
      [
        [178, 172 + offset],
        [190, 172 + offset],
        [184, 184 + offset],
      ],
      COLORS.ink,
    );
  };

  return {
    onDrag: (_deltaX, deltaY) => push(deltaY / STROKE_LENGTH),
    onArrow: (key) => {
      if (key === "ArrowDown") push(1);
      if (key === "ArrowUp") push(-1);
    },
    draw: (painter, _time, now) => {
      drawBackground(painter);
      drawRivals(painter, now);
      if (me) drawMe(painter, me, now);
    },
  };
};
