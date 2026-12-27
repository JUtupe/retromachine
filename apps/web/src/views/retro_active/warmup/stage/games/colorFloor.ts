import { i18n } from "@/i18n";
import { drawCharacter } from "../characters";
import { COLORS, clamp, type Painter } from "../painter";
import {
  type GameFactory,
  isPlaying,
  leaveGame,
  type StagePlayer,
} from "../types";

const COLUMNS = 4;
const ROWS = 3;
const FLOOR = { x: 40, y: 96, width: 320, height: 180 };
const TILE = { width: FLOOR.width / COLUMNS, height: FLOOR.height / ROWS };
const RUN_SPEED = 215;
const DROP_SECONDS = 1.15;
/** Falling a moment after the tiles vanish forgives the last step. */
const FALL_DELAY = 0.12;
const LAST_ROUND = 12;

// Shapes tell the tiles apart for people who do not see the colours.
const TILES = [
  { name: "green", color: COLORS.teal, label: COLORS.mint, shape: "circle" },
  {
    name: "yellow",
    color: COLORS.mustard,
    label: COLORS.mustard,
    shape: "triangle",
  },
  {
    name: "red",
    color: COLORS.tangerine,
    label: "#f08156",
    shape: "square",
  },
  { name: "white", color: COLORS.cream, label: COLORS.cream, shape: "diamond" },
] as const;

type Tile = (typeof TILES)[number];

const getSafeTileCount = (round: number) =>
  round <= 2 ? 3 : round <= 4 ? 2 : 1;

const drawShape = (
  painter: Painter,
  { shape }: Tile,
  x: number,
  y: number,
  size: number,
  color: string,
) => {
  if (shape === "circle") painter.circle(x, y, size, color);
  if (shape === "square") {
    painter.roundBox(
      x - size * 0.85,
      y - size * 0.85,
      size * 1.7,
      size * 1.7,
      2,
      color,
    );
  }
  if (shape === "triangle") {
    painter.polygon(
      [
        [x, y - size * 1.2],
        [x + size * 1.1, y + size * 0.8],
        [x - size * 1.1, y + size * 0.8],
      ],
      color,
    );
  }
  if (shape === "diamond") {
    painter.polygon(
      [
        [x, y - size * 1.2],
        [x + size, y],
        [x, y + size * 1.2],
        [x - size, y],
      ],
      color,
    );
  }
};

/** Survival: stand on the called colour before the other tiles vanish. */
export const createColorFloor: GameFactory = ({
  players,
  me,
  random,
  pointer,
}) => {
  const scale = players.length > 8 ? 0.72 : 0.9;
  let round = 0;
  let roundStart = 0;
  let limit = 0;
  let goal: Tile = TILES[0];
  let tiles: Tile[] = [];

  const startRound = () => {
    round += 1;
    limit = Math.max(1.05, 2.7 - round * 0.22);
    goal = random.pick(TILES);
    const wrong = TILES.filter((tile) => tile !== goal);
    const safe = getSafeTileCount(round);
    tiles = random.shuffle(
      Array.from({ length: COLUMNS * ROWS }, (_, index) =>
        index < safe ? goal : random.pick(wrong),
      ),
    );
  };

  const toStage = (player: StagePlayer) => ({
    x: FLOOR.x + player.x * FLOOR.width,
    y: FLOOR.y + player.y * FLOOR.height,
  });

  const getTile = (player: StagePlayer) => {
    const column = clamp(Math.floor(player.x * COLUMNS), 0, COLUMNS - 1);
    const row = clamp(Math.floor(player.y * ROWS), 0, ROWS - 1);
    return tiles[column + row * COLUMNS];
  };

  const run = (player: StagePlayer, step: number) => {
    const from = toStage(player);
    const toX = clamp(pointer.x, FLOOR.x + 6, FLOOR.x + FLOOR.width - 6);
    const toY = clamp(pointer.y, FLOOR.y + 8, FLOOR.y + FLOOR.height - 6);
    const distance = Math.hypot(toX - from.x, toY - from.y);
    if (distance < 3) return;
    const part = Math.min(1, (RUN_SPEED * step) / distance);
    player.x += ((toX - from.x) * part) / FLOOR.width;
    player.y += ((toY - from.y) * part) / FLOOR.height;
  };

  // Everyone starts on a tile of their own, as long as there are enough.
  players.forEach((player, index) => {
    const cell = (index * 5) % (COLUMNS * ROWS);
    player.x = ((cell % COLUMNS) + 0.5) / COLUMNS;
    player.y = (Math.floor(cell / COLUMNS) + 0.6) / ROWS;
  });
  if (me) Object.assign(pointer, toStage(me));
  startRound();

  const drawTiles = (painter: Painter, sinceDrop: number) => {
    const vanished =
      sinceDrop < 0
        ? 0
        : clamp(sinceDrop * 5) * (1 - clamp((sinceDrop - 0.85) * 4));
    tiles.forEach((tile, index) => {
      const gone = tile === goal ? 0 : vanished;
      if (gone > 0.97) return;
      const x = FLOOR.x + ((index % COLUMNS) + 0.5) * TILE.width;
      const y = FLOOR.y + (Math.floor(index / COLUMNS) + 0.5) * TILE.height;
      painter.isolated(() => {
        const { context } = painter;
        const left = -TILE.width / 2 + 2;
        const top = -TILE.height / 2;
        context.globalAlpha = 1 - gone;
        context.translate(x, y + gone * 16);
        context.scale(1 - gone * 0.25, 1 - gone * 0.25);
        painter.roundBox(
          left,
          top + 6,
          TILE.width - 4,
          TILE.height - 4,
          7,
          "rgba(0, 0, 0, 0.4)",
        );
        painter.roundBox(
          left,
          top + 2,
          TILE.width - 4,
          TILE.height - 6,
          7,
          tile.color,
        );
        context.globalAlpha *= 0.3;
        drawShape(painter, tile, 0, 0, 12, COLORS.ink);
      });
    });
  };

  const drawPerson = (painter: Painter, player: StagePlayer) => {
    const { x, y } = toStage(player);
    if (player.state !== "out") {
      drawCharacter(painter, player, x, y + 12, {
        scale,
        isRunning: player.isMoving,
      });
      return;
    }
    if (player.outFor > 0.5) return;
    painter.isolated(() => {
      painter.context.globalAlpha = 1 - player.outFor * 2;
      drawCharacter(painter, player, x, y + 12 + player.outFor * 30, {
        scale: scale - player.outFor,
        hasMarker: false,
      });
    });
  };

  return {
    update: (step, time) => {
      while (time >= roundStart + limit + DROP_SECONDS) {
        roundStart += limit + DROP_SECONDS;
        if (isPlaying(me)) {
          me.score = round;
          if (round >= LAST_ROUND) leaveGame(me, "finished");
        }
        startRound();
      }
      if (!isPlaying(me)) return;
      run(me, step);
      const hasDropped = time > roundStart + limit + FALL_DELAY;
      if (hasDropped && getTile(me) !== goal) leaveGame(me, "out");
    },
    draw: (painter, time) => {
      painter.box(0, 0, 400, 300, "#1b4f63");
      for (let wave = 0; wave < 9; wave++) {
        const x = 10 + wave * 47;
        const y = 284 + (wave % 2) * 7;
        painter.line([x, y], [x + 18, y], 2.5, "#2d6b82");
      }

      const sinceStart = time - roundStart;
      drawTiles(painter, sinceStart - limit);
      for (const player of [...players].sort((a, b) => a.y - b.y)) {
        drawPerson(painter, player);
      }

      painter.roundBox(112, 10, 176, 46, 10, COLORS.display);
      drawShape(painter, goal, 140, 33, 11, goal.color);
      painter.text(i18n.t(`warmup:stage.colors.${goal.name}`), 162, 34, {
        size: 23,
        color: goal.label,
        align: "left",
      });
      if (sinceStart < limit) {
        const left = clamp(1 - sinceStart / limit);
        painter.roundBox(112, 60, 176, 6, 3, "#173f50");
        painter.roundBox(112, 60, 176 * left, 6, 3, COLORS.cream);
      }
    },
  };
};
