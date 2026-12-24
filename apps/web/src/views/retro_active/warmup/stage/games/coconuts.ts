import { drawCharacter, drawClock, spread } from "../characters";
import { COLORS, clamp, type Painter, STAGE_WIDTH } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const LAST_SECOND = 32;
const GROUND_Y = 258;
const FALL_SECONDS = 1.15;
const BOUNCE_SECONDS = 0.5;
const RUN_SPEED = 235;
const BODY_RADIUS = 9;
const EDGE = 16;

interface Coconut {
  x: number;
  radius: number;
  landsAt: number;
}

/** Survival: run away from the shadows of falling coconuts. */
export const createCoconuts: GameFactory = ({
  players,
  me,
  random,
  pointer,
}) => {
  const coconuts: Coconut[] = [];
  for (let at = 0.5; at < LAST_SECOND - FALL_SECONDS; ) {
    // More at a time as it goes, so standing still stops working quickly.
    const wave = 1 + Math.floor(at / 11);
    for (let index = 0; index < wave; index++) {
      coconuts.push({
        x: random.between(EDGE, STAGE_WIDTH - EDGE),
        radius: random.between(8, 11),
        landsAt: at + FALL_SECONDS,
      });
    }
    at += Math.max(0.42, 0.7 - at * 0.01);
  }
  let landed = 0;

  const start = spread(players.length, { center: 200, width: 320, gap: 56 });
  players.forEach((player, index) => {
    player.x = start.at(index) / STAGE_WIDTH;
  });
  if (me) pointer.x = me.x * STAGE_WIDTH;

  const isHit = (player: StagePlayer, { x, radius }: Coconut) =>
    Math.abs(player.x * STAGE_WIDTH - x) < radius + BODY_RADIUS;

  const run = (player: StagePlayer, step: number) => {
    const x = player.x * STAGE_WIDTH;
    const distance = clamp(pointer.x, EDGE, STAGE_WIDTH - EDGE) - x;
    const moved =
      Math.sign(distance) * Math.min(Math.abs(distance), RUN_SPEED * step);
    player.x = (x + moved) / STAGE_WIDTH;
  };

  const drawBeach = (painter: Painter) => {
    const { context } = painter;
    painter.box(0, 0, 400, 300, "#8fd0d8");
    painter.circle(60, 56, 24, COLORS.amber);
    painter.box(0, 170, 400, 40, "#3f93a3");
    for (let wave = 0; wave < 8; wave++) {
      const x = 14 + wave * 54;
      const y = 184 + (wave % 3) * 7;
      painter.line([x, y], [x + 20, y], 2.4, "#79bfcb");
    }
    painter.box(0, 204, 400, 96, COLORS.sand);
    painter.ellipse(200, 206, 300, 14, COLORS.sand);

    painter.path(12, COLORS.walnut, () => {
      context.moveTo(388, 236);
      context.quadraticCurveTo(352, 130, 372, 44);
    });
    for (const [x, y] of [
      [-62, 18],
      [-50, -18],
      [-14, -34],
      [26, -26],
      [-40, 44],
    ]) {
      context.beginPath();
      context.moveTo(372, 44);
      context.quadraticCurveTo(372 + x * 0.6, 28 + y, 372 + x, 52 + y);
      context.quadraticCurveTo(372 + x * 0.4, 48 + y, 372, 44);
      context.fillStyle = "#3c7a4a";
      context.fill();
    }
  };

  const drawShadow = (painter: Painter, coconut: Coconut, time: number) => {
    const progress = 1 - (coconut.landsAt - time) / FALL_SECONDS;
    if (progress < 0 || progress > 1) return;
    painter.isolated(() => {
      painter.context.globalAlpha = 0.12 + 0.35 * progress;
      painter.ellipse(
        coconut.x,
        GROUND_Y + 2,
        4 + coconut.radius * 1.3 * progress,
        2 + 3.6 * progress,
        COLORS.display,
      );
    });
  };

  const drawCoconut = (painter: Painter, coconut: Coconut, time: number) => {
    const sinceLanding = time - coconut.landsAt;
    if (sinceLanding < -FALL_SECONDS || sinceLanding > BOUNCE_SECONDS) return;
    const fall = 1 + sinceLanding / FALL_SECONDS;
    const hasLanded = sinceLanding >= 0;
    const x = coconut.x + (hasLanded ? sinceLanding * 46 : 0);
    const y = hasLanded
      ? GROUND_Y - 8 - Math.sin(sinceLanding * 6.2) * 22
      : -14 + (GROUND_Y - 8) * fall * fall;
    painter.isolated(() => {
      if (hasLanded) painter.context.globalAlpha = clamp(1 - sinceLanding * 2);
      painter.circle(x, y, coconut.radius, COLORS.walnutDeep);
      painter.circle(x - 3, y - 2, 1.6, COLORS.display);
      painter.circle(x + 2, y - 3, 1.6, COLORS.display);
      painter.circle(x, y + 2, 1.6, COLORS.display);
    });
  };

  return {
    update: (step, time) => {
      if (isPlaying(me)) run(me, step);
      while (landed < coconuts.length && coconuts[landed].landsAt <= time) {
        if (isPlaying(me) && isHit(me, coconuts[landed])) leaveGame(me, "out");
        landed += 1;
      }
      if (!isPlaying(me)) return;
      me.score = Math.min(LAST_SECOND, time);
      if (time >= LAST_SECOND) leaveGame(me, "finished");
    },
    draw: (painter, time) => {
      drawBeach(painter);
      for (const coconut of coconuts) drawShadow(painter, coconut, time);

      // Those who lie down first, me at the front.
      const byDepth = [...players].sort(
        (a, b) =>
          Number(b.state === "out") - Number(a.state === "out") ||
          Number(a.isMe) - Number(b.isMe),
      );
      for (const player of byDepth) {
        const isOut = player.state === "out";
        drawCharacter(painter, player, player.x * STAGE_WIDTH, GROUND_Y, {
          isRunning: player.isMoving,
          isFaded: isOut,
          // Falls towards the middle, so nobody lies outside the screen.
          lean: isOut ? (player.x > 0.5 ? -1.45 : 1.45) : 0,
        });
      }
      for (const coconut of coconuts) drawCoconut(painter, coconut, time);
      drawClock(painter, time);
    },
  };
};
