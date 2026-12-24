import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import type { WarmupGameId, WarmupRound } from "shared/model/warmup/warmup";
import type { WarmupProgressListener } from "@/context/retro/RetroContext.context";
import { createStage, type Stage, type StagePerson } from "./stage/createStage";
import { WARMUP_CHANNELS } from "./warmupChannels";

export interface WarmupStageProps {
  gameId: WarmupGameId;
  round: WarmupRound;
  isFinished: boolean;
  myId: string | null;
  getPerson: (userId: string) => StagePerson;
  getServerTime: () => number;
  onProgress: (progress: WarmupProgressCommand) => void;
  subscribeToProgress: (listener: WarmupProgressListener) => () => void;
}

/** The TV screen during a game. Give it the round id as `key`. */
export function WarmupStage(props: WarmupStageProps) {
  const { gameId, round, isFinished } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage>(null);
  const isCalm = useReducedMotion() ?? false;
  // The stage lives as long as the round; later props reach it through `sync`.
  const latest = useRef({ ...props, isCalm });

  useEffect(() => {
    latest.current = { ...props, isCalm };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { getServerTime, subscribeToProgress, ...initial } = latest.current;
    const { id: roundId, startsAt, players } = initial.round;
    const stage = createStage({
      canvas,
      gameId: initial.gameId,
      round: initial.round,
      startTime: (getServerTime() - startsAt) / 1000,
      isFinished: initial.isFinished,
      myId: initial.myId,
      getPerson: initial.getPerson,
      isCalm: initial.isCalm,
      onProgress: (progress) => latest.current.onProgress(progress),
    });
    stageRef.current = stage;

    const isPlayer = players.some(({ userId }) => userId === initial.myId);
    if (isPlayer && !initial.isFinished) canvas.focus({ preventScroll: true });

    const unsubscribe = subscribeToProgress((event) => {
      if (event.roundId === roundId) stage.sync(event.players);
    });
    return () => {
      unsubscribe();
      stage.destroy();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isFinished) stageRef.current?.finish(round.players);
    else stageRef.current?.sync(round.players);
  }, [isFinished, round]);

  const { name, control } = WARMUP_CHANNELS[gameId];
  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      aria-label={`${name}. ${control}.`}
      data-testid="warmup-stage"
      className="block size-full touch-none outline-none"
    />
  );
}
