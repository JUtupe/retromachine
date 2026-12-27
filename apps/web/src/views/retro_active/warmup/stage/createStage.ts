import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import type {
  WarmupGameId,
  WarmupPlayer,
  WarmupRound,
} from "shared/model/warmup/warmup";
import { i18n } from "@/i18n";
import { WARMUP_CHANNELS } from "../warmupChannels";
import { GAMES } from "./games";
import {
  COLORS,
  clamp,
  createPainter,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "./painter";
import { createPodium } from "./podium";
import { createRandom } from "./random";
import {
  type ArrowKey,
  type GameContext,
  isPlaying,
  type StagePlayer,
  type StagePointer,
} from "./types";

const COUNT_SECONDS = 0.8;
const START_SIGN_SECONDS = 0.55;
/** How long "Koniec!" stays on before the podium. */
const END_SIGN_SECONDS = 1.3;
/** Joining later than this means watching: the game cannot be caught up. */
const LATEST_JOIN_SECONDS = 1;
const SEND_INTERVAL_SECONDS = 0.2;
/** Sent also when nothing changes, so the server knows I am still here. */
const HEARTBEAT_SECONDS = 1;
const LONGEST_STEP_SECONDS = 0.1;
const ARROW_STEP = 34;
const MOVING_PACE = 4;
const MOVING_SPEED = 12;

const PLAYER_COLORS = [
  { color: "#c24e26", initials: "#ffffff" },
  { color: "#e2a73a", initials: "#2a1d14" },
  { color: "#2a7d6c", initials: "#ffffff" },
  { color: "#8a4a62", initials: "#ffffff" },
  { color: "#3f6480", initials: "#ffffff" },
  { color: "#5b7f3a", initials: "#ffffff" },
  { color: "#f0a58a", initials: "#2a1d14" },
  { color: "#5a4a86", initials: "#ffffff" },
  { color: "#8fb8d0", initials: "#2a1d14" },
  { color: "#7a5a1e", initials: "#ffffff" },
  { color: "#b0476a", initials: "#ffffff" },
  { color: "#cfd08a", initials: "#2a1d14" },
];

export interface StagePerson {
  name: string;
  avatarUrl: string | null;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  gameId: WarmupGameId;
  round: WarmupRound;
  /** Seconds since the start of the round, negative during the countdown. */
  startTime: number;
  isFinished: boolean;
  myId: string | null;
  getPerson: (userId: string) => StagePerson;
  /** For people who asked their system for less motion. */
  isCalm: boolean;
  onProgress: (progress: WarmupProgressCommand) => void;
}

export interface Stage {
  /** Takes what the server knows about the others (or everyone at the end). */
  sync: (players: WarmupPlayer[]) => void;
  finish: (players: WarmupPlayer[]) => void;
  destroy: () => void;
}

const loadAvatar = (url: string | null) => {
  if (!url) return null;
  const image = new Image();
  image.src = url;
  return image;
};

const toStagePlayer = (
  { userId, ...player }: WarmupPlayer,
  index: number,
  { name, avatarUrl }: StagePerson,
  isMe: boolean,
): StagePlayer => {
  const { color, initials } = PLAYER_COLORS[index % PLAYER_COLORS.length];
  return {
    ...player,
    id: userId,
    name,
    color,
    initials: Array.from(name.trim()).slice(0, 2).join("") || "?",
    initialsColor: initials,
    avatar: loadAvatar(avatarUrl),
    isMe,
    outFor: player.state === "out" ? 1 : 0,
    pace: 0,
    isMoving: false,
    stride: 0,
  };
};

const round = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

const isArrowKey = (key: string): key is ArrowKey => key.startsWith("Arrow");

/** Runs one round of one game on the canvas, from the countdown to the podium. */
export const createStage = ({
  canvas,
  gameId,
  round: { id: roundId, seed, players: roundPlayers },
  startTime,
  isFinished,
  myId,
  getPerson,
  isCalm,
  onProgress,
}: StageOptions): Stage => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");
  const painter = createPainter(context);
  const { formatResult } = WARMUP_CHANNELS[gameId];

  const canPlay = !isFinished && startTime < LATEST_JOIN_SECONDS;
  const players = roundPlayers.map((player, index) =>
    toStagePlayer(
      player,
      index,
      getPerson(player.userId),
      canPlay && player.userId === myId && player.state === "playing",
    ),
  );
  const me = players.find(({ isMe }) => isMe) ?? null;
  const others = players.filter((player) => player !== me);
  /** Where the others are heading; they glide there between the messages. */
  let targets = new Map(roundPlayers.map((player) => [player.userId, player]));

  const pointer: StagePointer = {
    x: STAGE_WIDTH / 2,
    y: STAGE_HEIGHT / 2,
    isDown: false,
  };
  const gameContext: GameContext = {
    players,
    others,
    me,
    random: createRandom(seed),
    pointer,
  };
  const game = GAMES[gameId](gameContext);

  const createdAt = performance.now();
  const getTime = (now = performance.now()) =>
    startTime + (now - createdAt) / 1000;

  let lastFrameAt = createdAt;
  let lastTime = 0;
  let endedAt: number | null = isFinished ? Number.NEGATIVE_INFINITY : null;
  let podium: ReturnType<typeof createPodium> | null = null;
  let podiumAt = 0;
  let frame = 0;

  // --- What the server gets to know ---
  let sentAt = Number.NEGATIVE_INFINITY;
  let sentKey = "";
  let sequence = 0;

  const sendProgress = (time: number) => {
    if (!me) return;
    const progress = {
      state: me.state,
      score: round(me.score, 1),
      x: round(clamp(me.x), 3),
      y: round(clamp(me.y), 3),
    };
    const key = JSON.stringify(progress);
    const hasLeft = me.state !== "playing";
    if (hasLeft && key === sentKey) return;
    const interval =
      key === sentKey ? HEARTBEAT_SECONDS : SEND_INTERVAL_SECONDS;
    if (!hasLeft && time - sentAt < interval) return;

    sentAt = time;
    sentKey = key;
    // Based on the clock, so it keeps growing after the page is reopened.
    sequence = Math.max(Date.now(), sequence + 1);
    onProgress({ roundId, seq: sequence, ...progress });
  };

  // --- Movement ---
  const glideOthers = (step: number) => {
    const part = 1 - Math.exp(-step * 9);
    for (const player of others) {
      const target = targets.get(player.id);
      if (!target) continue;
      player.state = target.state;
      player.score += (target.score - player.score) * part;
      player.x += (target.x - player.x) * part;
      player.y += (target.y - player.y) * part;
    }
  };

  const moveEveryone = (step: number, time: number) => {
    const before = players.map(({ x, y, score }) => ({ x, y, score }));
    glideOthers(step);
    game.update?.(step, time);
    players.forEach((player, index) => {
      const last = before[index];
      const speed =
        Math.hypot(
          (player.x - last.x) * STAGE_WIDTH,
          (player.y - last.y) * STAGE_HEIGHT,
        ) / step;
      player.pace = (player.score - last.score) / step;
      player.isMoving = speed > MOVING_SPEED || player.pace > MOVING_PACE;
      if (player.isMoving) player.stride += step * 16;
      if (player.state === "out") player.outFor += step;
    });
  };

  // --- Signs over the game ---
  const drawSign = (text: string, size: number) => {
    painter.text(text, 200, 132, {
      size,
      color: COLORS.amber,
      weight: 800,
      outline: COLORS.display,
    });
  };

  const drawCountdown = (timeLeft: number) => {
    painter.box(0, 0, STAGE_WIDTH, STAGE_HEIGHT, "rgba(31, 21, 15, 0.5)");
    const count = Math.ceil(timeLeft / COUNT_SECONDS);
    if (count > 3) {
      drawSign(i18n.t("warmup:stage.ready"), 54);
    } else {
      const age = 1 - (timeLeft / COUNT_SECONDS - (count - 1));
      const grow = isCalm ? 1 : 1.25 - 0.25 * Math.min(1, age * 4);
      drawSign(String(count), 96 * grow);
    }
    const hint = i18n.t(
      me ? `warmup:channels.${gameId}.control` : "warmup:stage.watching",
    );
    const width = painter.measure(hint, 15, 600);
    painter.roundBox(
      200 - width / 2 - 14,
      212,
      width + 28,
      32,
      10,
      COLORS.display,
    );
    painter.text(hint, 200, 229, {
      size: 15,
      color: COLORS.cream,
      weight: 600,
    });
  };

  const drawSigns = (time: number) => {
    if (time < 0) drawCountdown(-time);
    else if (endedAt !== null || me?.state === "finished") {
      drawSign(i18n.t("warmup:stage.end"), 54);
    } else if (time < START_SIGN_SECONDS) {
      drawSign(i18n.t("warmup:stage.start"), 60);
    } else if (me?.state === "out" && me.outFor < 1.6) {
      drawSign(i18n.t("warmup:stage.out"), 44);
    }
  };

  const showPodium = (time: number) => {
    // `isMe` marks the person playing here; after a page reload nobody is.
    const everyone = players.map((player) => ({
      ...player,
      isMe: player.id === myId,
    }));
    podium = createPodium(everyone, formatResult, isCalm);
    podiumAt = time;
  };

  const tick = (now: number) => {
    const time = getTime(now);
    const step = clamp((now - lastFrameAt) / 1000, 0.001, LONGEST_STEP_SECONDS);
    lastFrameAt = now;

    if (endedAt === null && time >= 0) {
      moveEveryone(step, time);
      sendProgress(time);
      lastTime = time;
    }
    if (!podium && endedAt !== null && time - endedAt > END_SIGN_SECONDS) {
      showPodium(time);
    }

    const scale = canvas.width / STAGE_WIDTH;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (podium) {
      podium.draw(painter, time - podiumAt);
    } else {
      game.draw(painter, lastTime, now / 1000);
      drawSigns(time);
    }
    frame = requestAnimationFrame(tick);
  };

  // --- Mouse, touch and keyboard ---
  const isListening = () => endedAt === null && getTime() >= 0;

  const press = () => {
    pointer.isDown = true;
    if (isListening()) game.onPress?.(getTime());
  };
  const release = () => {
    pointer.isDown = false;
  };

  const movePointer = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * STAGE_WIDTH;
    const y = ((event.clientY - bounds.top) / bounds.height) * STAGE_HEIGHT;
    const [deltaX, deltaY] = [x - pointer.x, y - pointer.y];
    pointer.x = x;
    pointer.y = y;
    return [deltaX, deltaY] as const;
  };

  const handlePointerDown = (event: PointerEvent) => {
    canvas.setPointerCapture(event.pointerId);
    movePointer(event);
    press();
  };

  const handlePointerMove = (event: PointerEvent) => {
    // Fast turns of the crank need every point between two frames.
    const events = event.getCoalescedEvents?.() ?? [];
    for (const part of events.length > 0 ? events : [event]) {
      const delta = movePointer(part);
      if (pointer.isDown && isListening()) game.onDrag?.(...delta);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (key === " " || key === "Enter") {
      event.preventDefault();
      if (!event.repeat) press();
      return;
    }
    if (!isArrowKey(key)) return;
    event.preventDefault();
    const moves: Record<ArrowKey, [number, number]> = {
      ArrowUp: [0, -ARROW_STEP],
      ArrowDown: [0, ARROW_STEP],
      ArrowLeft: [-ARROW_STEP, 0],
      ArrowRight: [ARROW_STEP, 0],
    };
    const [moveX, moveY] = moves[key];
    pointer.x = clamp(pointer.x + moveX, 0, STAGE_WIDTH);
    pointer.y = clamp(pointer.y + moveY, 0, STAGE_HEIGHT);
    if (isListening()) game.onArrow?.(key);
  };

  const handleKeyUp = ({ key }: KeyboardEvent) => {
    if (key === " " || key === "Enter") release();
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener("pointerdown", handlePointerDown, { signal });
  canvas.addEventListener("pointermove", handlePointerMove, { signal });
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("keydown", handleKeyDown, { signal });
  canvas.addEventListener("keyup", handleKeyUp, { signal });
  canvas.addEventListener("blur", release, { signal });

  const resize = () => {
    const density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  frame = requestAnimationFrame(tick);

  const sync = (next: WarmupPlayer[]) => {
    targets = new Map(next.map((player) => [player.userId, player]));
    // The server may drop me, for example after a long break in connection.
    const mine = me && targets.get(me.id);
    if (mine && isPlaying(me) && mine.state === "out") me.state = "out";
  };

  return {
    sync,
    finish: (next) => {
      if (endedAt !== null) return;
      sync(next);
      for (const player of players) {
        const result = targets.get(player.id);
        if (!result) continue;
        player.state = result.state;
        player.score = result.score;
      }
      endedAt = getTime();
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      listeners.abort();
    },
  };
};
