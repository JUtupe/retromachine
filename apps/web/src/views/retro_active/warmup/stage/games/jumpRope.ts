import { drawCharacter, spread } from "../characters";
import { COLORS, clamp, type Painter, STAGE_WIDTH, TURN } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const JUMP_SECONDS = 0.52;
const JUMP_HEIGHT = 46;
/** Lower than this when the rope comes means a trip. */
const ROPE_CLEARANCE = 8;
const FIRST_PASS_AT = 2;
const FIRST_TURN_SECONDS = 1.5;
const FASTEST_TURN_SECONDS = 0.58;
const LAST_PASS = 45;
const GROUND_Y = 256;

const getJumpHeight = (sinceJump: number) => {
  const phase = sinceJump / JUMP_SECONDS;
  return phase < 0 || phase > 1 ? 0 : JUMP_HEIGHT * 4 * phase * (1 - phase);
};

/** Survival: jump over a rope that turns faster and faster. */
export const createJumpRope: GameFactory = ({ players, me }) => {
  const { spacing, at } = spread(players.length, {
    center: STAGE_WIDTH / 2,
    width: 284,
    gap: 47,
  });
  const scale = clamp(spacing / 40, 0.55, 1);

  let turnSeconds = FIRST_TURN_SECONDS;
  let previousPassAt = FIRST_PASS_AT - FIRST_TURN_SECONDS;
  let nextPassAt = FIRST_PASS_AT;
  let passes = 0;
  let jumpedAt = Number.NEGATIVE_INFINITY;

  const passRope = () => {
    passes += 1;
    if (isPlaying(me)) {
      if (getJumpHeight(nextPassAt - jumpedAt) < ROPE_CLEARANCE) {
        leaveGame(me, "out");
      } else {
        me.score = passes;
        if (passes >= LAST_PASS) leaveGame(me, "finished");
      }
    }
    turnSeconds = Math.max(FASTEST_TURN_SECONDS, turnSeconds * 0.95);
    previousPassAt = nextPassAt;
    nextPassAt += turnSeconds;
  };

  // Others who still play must have cleared the rope, so show them doing it.
  const getHeight = (player: StagePlayer, time: number) => {
    if (player.state === "out") return 0;
    if (player.isMe) return getJumpHeight(time - jumpedAt);
    if (time <= 0) return 0;
    const lead = JUMP_SECONDS / 2;
    return Math.max(
      getJumpHeight(time - nextPassAt + lead),
      passes > 0 ? getJumpHeight(time - previousPassAt + lead) : 0,
    );
  };

  const drawRope = (painter: Painter, angle: number) => {
    const swing = Math.cos(angle);
    painter.path(5, COLORS.tangerine, () => {
      for (let point = 0; point <= 25; point++) {
        const along = point / 25;
        const arch = Math.sin(Math.PI * along) ** 0.32;
        painter.context.lineTo(
          36 + along * 328,
          170 + arch * swing * (swing > 0 ? 84 : 104),
        );
      }
    });
  };

  const drawGym = (painter: Painter) => {
    painter.box(0, 0, 400, 300, COLORS.mustard);
    painter.isolated(() => {
      painter.context.globalAlpha = 0.35;
      for (let ray = 0; ray < 14; ray += 2) {
        const from = (ray / 14) * TURN + 0.2;
        const to = ((ray + 1) / 14) * TURN + 0.2;
        painter.polygon(
          [
            [200, 190],
            [200 + Math.cos(from) * 420, 190 + Math.sin(from) * 420],
            [200 + Math.cos(to) * 420, 190 + Math.sin(to) * 420],
          ],
          "#f0c060",
        );
      }
    });
    painter.box(0, 232, 400, 68, COLORS.walnut);
    painter.box(0, 232, 400, 5, COLORS.walnutDeep);
  };

  return {
    onPress: (time) => {
      if (isPlaying(me) && time - jumpedAt > JUMP_SECONDS) jumpedAt = time;
    },
    update: (_step, time) => {
      while (time >= nextPassAt) passRope();
    },
    draw: (painter, time) => {
      const angle = ((time - nextPassAt) / turnSeconds) * TURN;
      const isBehind = Math.sin(angle) > 0;

      drawGym(painter);
      if (isBehind) drawRope(painter, angle);
      for (const x of [30, 370]) {
        painter.roundBox(x - 6, 164, 12, 98, 4, COLORS.walnutDeep);
        painter.circle(x, 170, 9, COLORS.ink);
      }
      players.forEach((player, index) => {
        const isOut = player.state === "out";
        drawCharacter(painter, player, at(index), GROUND_Y, {
          scale,
          height: getHeight(player, time),
          isFaded: isOut,
          lean: isOut ? Math.min(1, player.outFor * 4) * 1.5 : 0,
        });
      });
      if (!isBehind) drawRope(painter, angle);
      painter.text(passes, 200, 34, {
        size: 34,
        color: COLORS.ink,
        weight: 800,
      });
    },
  };
};
