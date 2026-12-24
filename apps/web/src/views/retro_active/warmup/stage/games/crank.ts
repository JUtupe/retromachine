import { drawHead, fitHead, spread } from "../characters";
import { COLORS, type Painter, TURN } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const TURNS_TO_TOP = 15;
const AXLE = { x: 108, y: 170 };
const HANDLE_RADIUS = 54;
/** Radians per arrow key press. */
const KEY_SPIN = 0.55;

/** Race: turn the crank to pull your bucket out of the well. */
export const createCrank: GameFactory = ({ players, me, pointer }) => {
  const shafts = spread(players.length, { center: 300, width: 158, gap: 29 });

  let angle = -1;
  let direction = 0;
  let pointerAngle: number | null = null;
  let hasTurned = false;

  // Either way round is fine, but only the one chosen first pulls the rope.
  const spin = (delta: number) => {
    if (!isPlaying(me)) return;
    if (direction === 0 && Math.abs(delta) > 0.02) direction = Math.sign(delta);
    angle += delta;
    if (delta * direction <= 0) return;
    hasTurned = true;
    me.score = Math.min(
      100,
      me.score + ((delta * direction) / (TURN * TURNS_TO_TOP)) * 100,
    );
    if (me.score >= 100) leaveGame(me, "finished");
  };

  const followPointer = () => {
    const x = pointer.x - AXLE.x;
    const y = pointer.y - AXLE.y;
    if (Math.hypot(x, y) < 8) return;
    const next = Math.atan2(y, x);
    if (pointerAngle !== null) {
      const turned = next - pointerAngle;
      spin(turned - TURN * Math.round(turned / TURN));
      if (isPlaying(me)) angle = next;
    }
    pointerAngle = next;
  };

  const drawWell = (painter: Painter) => {
    painter.box(0, 0, 400, 300, "#bfe0d6");
    painter.ellipse(90, 262, 190, 70, "#7fae74");
    painter.box(0, 238, 206, 62, COLORS.grass);
    painter.box(200, 96, 200, 14, COLORS.grass);
    painter.box(200, 108, 200, 192, COLORS.walnutDeep);
    painter.box(200, 170, 200, 60, "#5d3820");
    for (const [x, y] of [
      [207, 140],
      [394, 200],
      [206, 250],
      [393, 276],
      [395, 130],
    ]) {
      painter.ellipse(x, y, 4, 3, "#9a7350");
    }
  };

  const drawShaft = (painter: Painter, player: StagePlayer, index: number) => {
    const x = shafts.at(index);
    const size = shafts.spacing / 29;
    const head = fitHead(index, shafts.spacing, player.isMe ? 13 : 11);
    const bucketY = 270 - player.score * 1.66;
    painter.roundBox(
      x - 11 * size,
      96,
      22 * size,
      190,
      [0, 0, 8, 8],
      COLORS.display,
    );
    painter.line([x, 72], [x, bucketY - 10], 1.8, COLORS.metal);
    painter.polygon(
      [
        [x - 9 * size, bucketY - 9],
        [x + 9 * size, bucketY - 9],
        [x + 7 * size, bucketY + 9],
        [x - 7 * size, bucketY + 9],
      ],
      player.isMe ? COLORS.mustard : "#8f9aa0",
    );
    painter.roundBox(x - 10 * size, bucketY - 11, 20 * size, 4, 2, "#c9d0d3");
    for (const side of [-12, 12]) {
      painter.line(
        [x + side * size, 96],
        [x + side * size, 70],
        3 * size,
        COLORS.walnut,
      );
    }
    painter.isolated(() => {
      painter.context.globalAlpha = player.state === "out" ? 0.45 : 1;
      drawHead(painter, player, x, 64 - head.lift, head.radius);
    });
  };

  const drawCrank = (painter: Painter, now: number) => {
    const { x, y } = AXLE;
    painter.line([x, y], [x - 34, 270], 10, COLORS.walnut);
    painter.line([x, y], [x + 34, 270], 10, COLORS.walnut);
    painter.circle(x, y, 60, COLORS.walnut);
    painter.circle(x, y, 49, "#a87450");
    for (let spoke = 0; spoke < 4; spoke++) {
      const spokeAngle = angle + (spoke * Math.PI) / 2;
      painter.line(
        [x, y],
        [x + Math.cos(spokeAngle) * 52, y + Math.sin(spokeAngle) * 52],
        7,
        COLORS.walnut,
      );
    }
    painter.circle(x, y, 11, COLORS.ink);

    const handleX = x + Math.cos(angle) * HANDLE_RADIUS;
    const handleY = y + Math.sin(angle) * HANDLE_RADIUS;
    painter.circle(handleX, handleY + 2, 14, "rgba(0, 0, 0, 0.3)");
    painter.circle(handleX, handleY, 14, COLORS.tangerine);
    painter.circle(handleX - 4, handleY - 4, 4, "#e58a63");

    if (!me || hasTurned) return;
    const start = now * 2;
    painter.path(5, COLORS.ink, () => {
      painter.context.arc(x, y, 76, start, start + 1.5);
    });
    painter.isolated(() => {
      const tip = start + 1.62;
      painter.context.translate(x + Math.cos(tip) * 76, y + Math.sin(tip) * 76);
      painter.context.rotate(tip + Math.PI / 2);
      painter.polygon(
        [
          [-4, -9],
          [-4, 9],
          [9, 0],
        ],
        COLORS.ink,
      );
    });
  };

  return {
    onPress: () => {
      pointerAngle = null;
      followPointer();
    },
    onDrag: followPointer,
    onArrow: (key) => {
      if (key === "ArrowRight" || key === "ArrowDown") spin(KEY_SPIN);
      if (key === "ArrowLeft" || key === "ArrowUp") spin(-KEY_SPIN);
    },
    draw: (painter, _time, now) => {
      if (!me) angle = (players[0]?.score ?? 0) * 0.01 * TURNS_TO_TOP * TURN;
      drawWell(painter);
      players.forEach((player, index) => {
        drawShaft(painter, player, index);
      });
      drawCrank(painter, now);
    },
  };
};
