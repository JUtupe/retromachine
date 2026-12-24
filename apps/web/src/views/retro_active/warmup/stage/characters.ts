import { COLORS, clamp, type Painter, TURN } from "./painter";
import type { StagePlayer } from "./types";

const HEAD_RADIUS = 12;

export const drawHead = (
  painter: Painter,
  player: StagePlayer,
  x: number,
  y: number,
  radius: number,
) => {
  const { avatar } = player;
  const inner = radius * 0.86;
  painter.circle(x, y, radius, COLORS.cream);
  if (!avatar?.complete || avatar.naturalWidth === 0) {
    painter.circle(x, y, inner, player.color);
    painter.text(player.initials, x, y + radius * 0.06, {
      size: radius * 0.86,
      color: player.initialsColor,
      weight: 600,
    });
    return;
  }

  painter.isolated(() => {
    painter.context.beginPath();
    painter.context.arc(x, y, inner, 0, TURN);
    painter.context.clip();
    painter.context.drawImage(
      avatar,
      x - inner,
      y - inner,
      inner * 2,
      inner * 2,
    );
  });
};

interface CharacterPose {
  scale?: number;
  /** Height above the ground. */
  height?: number;
  /** Lean in radians. */
  lean?: number;
  /** 0-1, pressed down before a jump or while pumping. */
  squash?: number;
  isRunning?: boolean;
  isFaded?: boolean;
  hasMarker?: boolean;
}

/** A little person whose head is the avatar; `y` is the ground. */
export const drawCharacter = (
  painter: Painter,
  player: StagePlayer,
  x: number,
  y: number,
  {
    scale = 1,
    height = 0,
    lean = 0,
    squash = 0,
    isRunning = false,
    isFaded = false,
    hasMarker = player.isMe,
  }: CharacterPose = {},
) => {
  const { context } = painter;
  painter.isolated(() => {
    const baseAlpha = context.globalAlpha;
    context.translate(x, y);
    context.globalAlpha = baseAlpha * 0.22;
    painter.ellipse(
      0,
      1,
      12 * scale * (1 - height / 130),
      3.6 * scale,
      COLORS.display,
    );
    context.globalAlpha = baseAlpha * (isFaded ? 0.45 : 1);
    context.translate(0, -height);
    context.scale(scale * (1 + squash * 0.4), scale * (1 - squash));
    context.rotate(lean);

    const step = isRunning ? Math.sin(player.stride) * 5 : 0;
    painter.line([-4, -9], [-4 + step, -2], 4.4, COLORS.ink);
    painter.line([4, -9], [4 - step, -2], 4.4, COLORS.ink);
    painter.roundBox(-9, -26, 18, 19, 7, player.color);
    drawHead(painter, player, 0, -34, HEAD_RADIUS);
  });

  if (!hasMarker || isFaded) return;
  const tip = y - height - 52 * scale;
  painter.polygon(
    [
      [x - 5, tip - 7],
      [x + 5, tip - 7],
      [x, tip],
    ],
    COLORS.cream,
  );
  painter.polygon(
    [
      [x - 3.6, tip - 6.2],
      [x + 3.6, tip - 6.2],
      [x, tip - 1.2],
    ],
    COLORS.tangerine,
  );
};

/** Rays of a popping balloon; `age` in seconds. */
export const drawBang = (
  painter: Painter,
  x: number,
  y: number,
  radius: number,
  color: string,
  age: number,
) => {
  painter.isolated(() => {
    painter.context.globalAlpha = clamp(1 - age * 1.2);
    const start = radius * (0.6 + age * 1.6);
    for (let ray = 0; ray < 12; ray++) {
      const cos = Math.cos((ray / 12) * TURN);
      const sin = Math.sin((ray / 12) * TURN);
      const end = start + radius * 0.4;
      painter.line(
        [x + cos * start, y + sin * start],
        [x + cos * end, y + sin * end],
        4,
        color,
      );
    }
  });
};

export const drawClock = (painter: Painter, seconds: number) => {
  painter.roundBox(176, 8, 48, 24, 7, COLORS.display);
  painter.text(Math.max(0, Math.ceil(seconds)), 200, 21, {
    size: 16,
    color: COLORS.amber,
  });
};

/**
 * Heads over a row of narrow things. When crowded, every other head goes up a
 * step, so the faces stay big enough to recognise.
 */
export const fitHead = (index: number, spacing: number, radius: number) => {
  const isCrowded = radius * 2 > spacing;
  const fitted = isCrowded ? Math.min(radius, spacing * 0.8) : radius;
  return {
    radius: fitted,
    lift: isCrowded && index % 2 === 1 ? fitted * 1.7 : 0,
  };
};

/** Places `count` people side by side around `center`, closer when crowded. */
export const spread = (
  count: number,
  { center, width, gap }: { center: number; width: number; gap: number },
) => {
  const spacing = count > 1 ? Math.min(gap, width / (count - 1)) : gap;
  return {
    spacing,
    at: (index: number) => center + (index - (count - 1) / 2) * spacing,
  };
};
