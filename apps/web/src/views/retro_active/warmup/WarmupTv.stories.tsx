import type { Meta, StoryObj } from "@storybook/react-vite";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  WARMUP_DRAW_MS,
  WARMUP_GAMES,
  type WarmupGameId,
  type WarmupPlayer,
  type WarmupState,
} from "shared/model/warmup/warmup";
import type { WarmupProgressListener } from "@/context/retro/RetroContext.context";
import { WarmupGuide } from "./WarmupGuide";
import { WarmupTv } from "./WarmupTv";

const NAMES = [
  "Ty",
  "Ola",
  "Kuba",
  "Marta",
  "Tomek",
  "Iga",
  "Bartek",
  "Zosia",
  "Adam",
  "Ewa",
  "Leon",
  "Hania",
];
const MY_ID = "0";
const COUNTDOWN_MS = 4000;

const getPerson = (userId: string) => ({
  name: NAMES[Number(userId)] ?? "Ktoś z zespołu",
  avatarUrl: null,
});
const getMode = (gameId: WarmupGameId) =>
  WARMUP_GAMES.find(({ id }) => id === gameId)?.mode;

const createPlayers = (count: number): WarmupPlayer[] =>
  Array.from({ length: count }, (_, index) => ({
    userId: String(index),
    state: "playing",
    score: 0,
    x: 0.5,
    y: 0.5,
  }));

/** Moves made-up teammates the way the real ones would report it. */
const moveBot = (
  bot: WarmupPlayer,
  gameId: WarmupGameId,
  seconds: number,
): WarmupPlayer => {
  if (bot.state !== "playing") return bot;
  const mode = getMode(gameId);
  const wander = (value: number) =>
    Math.max(0.05, Math.min(0.95, value + (Math.random() - 0.5) * 0.25));
  const moved = { ...bot, x: wander(bot.x), y: wander(bot.y) };

  if (mode === "race") {
    const score = Math.min(100, bot.score + Math.random() * 2.6);
    return { ...moved, score, state: score >= 100 ? "finished" : "playing" };
  }
  if (mode === "timed") {
    const score = bot.score + (Math.random() < 0.18 ? 1 : 0);
    return { ...moved, score, state: seconds >= 16 ? "finished" : "playing" };
  }
  const falls = seconds > 3 && Math.random() < 0.012;
  const score = gameId === "coconuts" ? seconds : Math.floor(seconds / 2);
  return { ...moved, score, state: falls ? "out" : "playing" };
};

const isOver = (players: WarmupPlayer[], gameId: WarmupGameId) => {
  const playing = players.filter(({ state }) => state === "playing").length;
  const mode = getMode(gameId);
  if (mode === "race") return players.some(({ state }) => state === "finished");
  return playing <= (mode === "survival" && players.length > 1 ? 1 : 0);
};

interface FakeRoomProps {
  status: WarmupState["status"];
  gameId: WarmupGameId;
  playerCount: number;
  isAdmin: boolean;
}

/** A whole room without a server: draw, play and see the podium. */
function FakeRoom({ status, gameId, playerCount, isAdmin }: FakeRoomProps) {
  const players = useRef(createPlayers(playerCount));
  const listeners = useRef(new Set<WarmupProgressListener>());
  const [warmup, setWarmup] = useState<WarmupState>(() => ({
    status,
    gameId: status === "pending" ? null : gameId,
    drawEndsAt: status === "drawing" ? Date.now() + WARMUP_DRAW_MS : null,
    skippedGames: { "1": "crank" },
    round:
      status === "playing" || status === "finished"
        ? {
            id: "first",
            seed: 7,
            startsAt: Date.now() + COUNTDOWN_MS,
            players: players.current.map((player, index) => ({
              ...player,
              score: status === "finished" ? 90 - index * 11 : 0,
            })),
          }
        : null,
  }));

  useEffect(() => {
    if (warmup.status !== "drawing" || !warmup.drawEndsAt) return;
    const timeout = setTimeout(
      () => setWarmup((current) => ({ ...current, status: "revealed" })),
      warmup.drawEndsAt - Date.now(),
    );
    return () => clearTimeout(timeout);
  }, [warmup.status, warmup.drawEndsAt]);

  const { round, gameId: playedGame } = warmup;
  const isPlaying = warmup.status === "playing";
  const roundId = round?.id;
  const startsAt = round?.startsAt ?? 0;
  useEffect(() => {
    if (!isPlaying || !roundId || !playedGame) return;
    const interval = setInterval(() => {
      const seconds = (Date.now() - startsAt) / 1000;
      if (seconds < 0) return;
      players.current = players.current.map((player) =>
        player.userId === MY_ID ? player : moveBot(player, playedGame, seconds),
      );
      for (const listener of listeners.current) {
        listener({ roundId, players: players.current });
      }
      if (!isOver(players.current, playedGame)) return;
      setWarmup((current) => ({
        ...current,
        status: "finished",
        round: current.round && { ...current.round, players: players.current },
      }));
    }, 200);
    return () => clearInterval(interval);
  }, [isPlaying, roundId, playedGame, startsAt]);

  const subscribe = useCallback((listener: WarmupProgressListener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const draw = () => {
    const pool = WARMUP_GAMES.filter(({ id }) => id !== warmup.gameId);
    setWarmup({
      ...warmup,
      status: "drawing",
      gameId: pool[Math.floor(Math.random() * pool.length)].id,
      drawEndsAt: Date.now() + WARMUP_DRAW_MS,
      round: null,
    });
  };

  const start = () => {
    players.current = createPlayers(playerCount);
    setWarmup({
      ...warmup,
      status: "playing",
      round: {
        id: String(Date.now()),
        seed: Math.floor(Math.random() * 1e9),
        startsAt: Date.now() + COUNTDOWN_MS,
        players: players.current,
      },
    });
  };

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <WarmupTv
        warmup={warmup}
        isAdmin={isAdmin}
        myId={MY_ID}
        presentCount={playerCount}
        teamCount={playerCount + 1}
        getPerson={getPerson}
        getServerTime={Date.now}
        onDraw={draw}
        onStart={start}
        onProgress={({ state, score, x, y }) => {
          players.current = players.current.map((player) =>
            player.userId === MY_ID
              ? { userId: MY_ID, state, score, x, y }
              : player,
          );
        }}
        subscribeToProgress={subscribe}
      />
      <WarmupGuide
        warmup={warmup}
        myId={MY_ID}
        getPerson={getPerson}
        onToggleSkip={(id) =>
          setWarmup(({ skippedGames, ...current }) => {
            const { [MY_ID]: skipped, ...others } = skippedGames;
            return {
              ...current,
              skippedGames:
                skipped === id ? others : { ...others, [MY_ID]: id },
            };
          })
        }
      />
    </div>
  );
}

const meta = {
  title: "retro/warmup/WarmupTv",
  component: FakeRoom,
  args: {
    status: "pending",
    gameId: "pump",
    playerCount: 6,
    isAdmin: true,
  },
  argTypes: {
    gameId: { control: "select", options: WARMUP_GAMES.map(({ id }) => id) },
    playerCount: { control: { type: "range", min: 1, max: 12 } },
  },
  render: (args) => <FakeRoom key={JSON.stringify(args)} {...args} />,
} satisfies Meta<typeof FakeRoom>;
export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeDraw: Story = {};
export const Drawing: Story = { args: { status: "drawing", gameId: "moles" } };
export const Drawn: Story = {
  args: { status: "revealed", gameId: "coconuts" },
};
export const Playing: Story = { args: { status: "playing" } };
export const CrowdedGame: Story = {
  args: { status: "playing", gameId: "jump-rope", playerCount: 12 },
};
export const Podium: Story = { args: { status: "finished" } };
export const Member: Story = { args: { status: "revealed", isAdmin: false } };
