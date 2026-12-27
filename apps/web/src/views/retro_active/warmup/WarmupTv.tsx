import type { TFunction } from "i18next";
import { DicesIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { WARMUP_GAMES, type WarmupState } from "shared/model/warmup/warmup";
import { Button } from "@/components/ui/button";
import { ChannelIdent } from "./tv/ChannelIdent";
import { TestCard } from "./tv/TestCard";
import { TvKnob } from "./tv/TvKnob";
import { TvNoise } from "./tv/TvNoise";
import { useChannelDraw } from "./tv/useChannelDraw";
import { WarmupStage, type WarmupStageProps } from "./WarmupStage";
import { WARMUP_CHANNELS } from "./warmupChannels";
import { getWinnerText, rankPlayers } from "./warmupResults";

interface WarmupTvProps
  extends Pick<
    WarmupStageProps,
    | "myId"
    | "getPerson"
    | "getServerTime"
    | "onProgress"
    | "subscribeToProgress"
  > {
  warmup: WarmupState;
  isAdmin: boolean;
  presentCount: number;
  teamCount: number;
  onDraw: () => void;
  onStart: () => void;
}

const DRAW_LABELS = {
  pending: "tv.draw",
  drawing: "tv.drawing",
  revealed: "tv.drawAgain",
  playing: "tv.drawAgain",
  finished: "tv.drawAgain",
} as const satisfies Record<WarmupState["status"], string>;

/** What a screen reader hears when the TV changes. */
const getAnnouncement = (
  t: TFunction<"warmup">,
  { status, gameId }: WarmupState,
  results: { place: number; name: string; isMe: boolean }[],
) => {
  if (status === "drawing") return t("tv.announcements.drawing");
  if (!gameId) return "";
  const name = t(`channels.${gameId}.name`);
  if (status === "revealed") return t("tv.announcements.revealed", { name });
  if (status === "playing") {
    const control = t(`channels.${gameId}.control`);
    return t("tv.announcements.playing", { name, control });
  }
  return getWinnerText(results);
};

function TvButtons({
  warmup: { status, gameId },
  onDraw,
  onStart,
}: Pick<WarmupTvProps, "warmup" | "onDraw" | "onStart">) {
  const { t } = useTranslation("warmup");
  const isBusy = status === "drawing" || status === "playing";
  const isFinished = status === "finished";
  return (
    <div className="flex flex-col gap-3 max-sm:justify-center">
      <Button
        className="h-11 w-full"
        data-testid="warmup-draw"
        disabled={isBusy}
        onClick={onDraw}
      >
        <DicesIcon />
        {t(DRAW_LABELS[status])}
      </Button>
      <Button
        className="h-11 w-full bg-accent text-accent-foreground"
        data-testid="warmup-start"
        disabled={isBusy || !gameId}
        onClick={onStart}
      >
        {isFinished ? <RotateCcwIcon /> : <PlayIcon />}
        {t(isFinished ? "tv.playAgain" : "tv.start")}
      </Button>
    </div>
  );
}

export function WarmupTv({
  warmup,
  isAdmin,
  presentCount,
  teamCount,
  onDraw,
  onStart,
  ...stageProps
}: WarmupTvProps) {
  const { t } = useTranslation("warmup");
  const { status, gameId, round, skippedGames } = warmup;
  const { myId, getPerson, getServerTime } = stageProps;
  const isCalm = useReducedMotion() ?? false;
  const { channel, knobPosition, hasPicture } = useChannelDraw(
    warmup,
    getServerTime,
  );

  // On a phone the guide is below the TV, so nobody misses the start there.
  const tvRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (status !== "drawing" && status !== "playing") return;
    tvRef.current?.scrollIntoView({
      block: "nearest",
      behavior: isCalm ? "auto" : "smooth",
    });
  }, [status, isCalm]);

  const isDrawing = status === "drawing";
  const shownGame = channel === null ? null : WARMUP_GAMES[channel].id;
  // A skipped channel has nothing on, so only the noise is there.
  const isOnAir =
    !isDrawing ||
    (hasPicture &&
      !isCalm &&
      shownGame !== null &&
      !Object.values(skippedGames).includes(shownGame));

  const results =
    status === "finished" && round
      ? rankPlayers(round.players).map((player) => ({
          ...player,
          name: getPerson(player.userId).name,
          isMe: player.userId === myId,
        }))
      : [];

  const renderScreen = () => {
    if (gameId && round) {
      return (
        <WarmupStage
          key={round.id}
          {...stageProps}
          gameId={gameId}
          round={round}
          isFinished={status === "finished"}
        />
      );
    }
    if (shownGame && gameId && isOnAir)
      return <ChannelIdent gameId={shownGame} />;
    if (isDrawing) return <TvNoise isStill={isCalm} />;
    return <TestCard presentCount={presentCount} teamCount={teamCount} />;
  };

  return (
    <section
      ref={tvRef}
      aria-label={t("tv.label")}
      data-testid="warmup-tv"
      data-status={status}
      className="grid scroll-m-4 grid-cols-[minmax(0,1fr)_9.5rem] gap-3.5 rounded-3xl bg-walnut bg-[repeating-linear-gradient(178deg,transparent_0_13px,rgba(0,0,0,0.07)_13px_14px)] p-3.5 shadow-md max-sm:grid-cols-1 max-sm:gap-2.5 max-sm:p-2.5"
    >
      <div className="rounded-[36px] bg-display p-2.5 max-sm:rounded-[28px] max-sm:p-2">
        <div className="@container relative aspect-4/3 select-none overflow-clip rounded-[28px] bg-[#3a332c] outline-ring has-[canvas:focus-visible]:outline-3 max-sm:rounded-[21px]">
          <div className="absolute inset-0">{renderScreen()}</div>
          {isDrawing && channel !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[5%] right-[6%] rounded-[1cqw] bg-display/80 px-[2.4cqw] py-[1cqw] font-bold font-mono text-[#d9fff2] text-[9cqw] leading-none"
            >
              {channel + 1}
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[repeating-linear-gradient(0deg,rgba(31,21,15,0.05)_0_1px,transparent_1px_3px)] shadow-[inset_0_0_46px_rgba(31,21,15,0.42)]"
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)] max-sm:content-center">
        <div
          aria-hidden="true"
          className="rounded-lg bg-display py-2 text-center font-bold font-mono text-3xl text-display-foreground leading-none shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] max-sm:hidden"
        >
          {channel === null ? "–" : channel + 1}
        </div>
        <TvKnob position={knobPosition} className="w-full max-sm:row-span-2" />
        {isAdmin ? (
          <TvButtons warmup={warmup} onDraw={onDraw} onStart={onStart} />
        ) : (
          <p className="text-balance text-center text-[#fbf3e2] text-sm max-sm:self-center max-sm:text-left">
            {t("tv.facilitatorOnly")}
          </p>
        )}
        <div
          aria-hidden="true"
          className="min-h-3.5 flex-1 rounded-md bg-[repeating-linear-gradient(0deg,var(--walnut-deep)_0_4px,transparent_4px_9px)] max-sm:hidden"
        />
      </div>

      <div
        aria-live="polite"
        data-testid="warmup-announcement"
        className="sr-only"
      >
        {getAnnouncement(t, warmup, results)}
      </div>
      {gameId && results.length > 0 && (
        <ol
          aria-label={t("tv.results")}
          data-testid="warmup-results"
          className="sr-only"
        >
          {results.map((player) => (
            <li key={player.userId}>
              {`${player.place}. ${player.name}, ${WARMUP_CHANNELS[gameId].formatResult(player)}`}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
