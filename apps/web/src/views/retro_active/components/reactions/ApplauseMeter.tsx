import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CLAP_TIMEOUT_MS,
  getWholeTeamSize,
} from "shared/model/retro/reactions";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { cn } from "@/lib/utils";
import { COLORS, clamp } from "@/views/retro_active/warmup/stage/painter";
import { useReactionListener, useReactions } from "./ReactionsContext.hook";
import { playReactionSound } from "./reactionSounds";

const OVATION_MS = 2600;
/** The needle turns this many degrees to each side. */
const NEEDLE_RANGE = 56;
const TICKS = Array.from({ length: 11 }, (_, index) => ({
  angle: -NEEDLE_RANGE + index * (NEEDLE_RANGE / 5),
  isLong: index % 5 === 0,
  isRed: index > 8,
}));
/** Seconds between the claps of one person. */
const CLAP_PACE = 0.34;

/** A needle that lags behind and trembles, like the one in an amplifier. */
const useNeedle = (goal: number, clapperCount: number) => {
  const needleRef = useRef<SVGGElement>(null);
  const level = useRef(0);

  useEffect(() => {
    let frame = 0;
    let lastFrameAt = performance.now();
    let sinceClap = CLAP_PACE;
    const move = (now: number) => {
      const step = Math.min(0.05, (now - lastFrameAt) / 1000);
      lastFrameAt = now;
      const pace = goal > level.current ? 2.6 : 1.5;
      level.current += (goal - level.current) * (1 - Math.exp(-step * pace));
      const tremble =
        clapperCount > 0
          ? Math.sin(now / 45) * 0.025 + Math.sin(now / 71) * 0.02
          : 0;
      const shown = clamp(level.current + tremble, 0, 1.02);
      const degrees = (shown * 2 - 1) * NEEDLE_RANGE;
      needleRef.current?.setAttribute("transform", `rotate(${degrees} 97 100)`);

      sinceClap += step;
      if (clapperCount > 0 && sinceClap > CLAP_PACE / Math.sqrt(clapperCount)) {
        sinceClap = 0;
        playReactionSound("clap", { pan: Math.random() - 0.5 });
      }
      if (goal > 0 || level.current > 0.01) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [goal, clapperCount]);

  return needleRef;
};

/** Slides out from under the top bar when somebody claps. */
export const ApplauseMeter = () => {
  const { t } = useTranslation("retro");
  const { effects } = useReactions();
  const { activeUsers, teamUsers } = useRetro();
  const [clapperIds, setClapperIds] = useState<string[]>([]);
  const [isOvation, setIsOvation] = useState(false);
  const timers = useRef(new Map<string, number>());
  const panelRef = useRef<HTMLDivElement>(null);
  const ovationSize = getWholeTeamSize(activeUsers.length);
  const isFull = clapperIds.length >= ovationSize;
  const needleRef = useNeedle(
    Math.min(1, clapperIds.length / ovationSize),
    clapperIds.length,
  );

  useReactionListener(({ userId, reaction }) => {
    if (reaction.type !== "clap") return;
    window.clearTimeout(timers.current.get(userId));
    timers.current.set(
      userId,
      window.setTimeout(() => {
        timers.current.delete(userId);
        setClapperIds((ids) => ids.filter((id) => id !== userId));
      }, CLAP_TIMEOUT_MS),
    );
    setClapperIds((ids) => (ids.includes(userId) ? ids : [...ids, userId]));
  });

  useEffect(() => {
    const current = timers.current;
    return () => {
      for (const timer of current.values()) window.clearTimeout(timer);
      current.clear();
    };
  }, []);

  useEffect(() => {
    if (!isFull) return;
    // Gives the needle the time to climb to the red part.
    const timeout = window.setTimeout(() => {
      setIsOvation(true);
      playReactionSound("ovation");
      const box = panelRef.current?.getBoundingClientRect();
      for (const side of box ? [0, 1] : []) {
        effects.current?.burst({
          from: {
            x: (box?.left ?? 0) + (box?.width ?? 0) * side,
            y: (box?.top ?? 0) + (box?.height ?? 0) * 0.6,
          },
          count: 60,
          shape: "paper",
          colors: [COLORS.mustard, COLORS.amber, COLORS.tangerine, COLORS.teal],
          direction: side === 1 ? -0.5 : Math.PI + 0.5,
          spread: 0.8,
          speed: 620,
          gravity: 420,
          drag: 1.5,
          size: [7, 12],
          lifetime: [1.4, 2.6],
        });
      }
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [isFull, effects]);

  useEffect(() => {
    if (!isOvation) return;
    const timeout = window.setTimeout(() => setIsOvation(false), OVATION_MS);
    return () => window.clearTimeout(timeout);
  }, [isOvation]);

  const isShown = clapperIds.length > 0 || isOvation;

  return (
    <div
      ref={panelRef}
      aria-hidden={!isShown}
      data-testid="applause-meter"
      data-shown={isShown}
      className={cn(
        "pointer-events-none absolute top-3 left-1/2 w-53 -translate-x-1/2 rounded-2xl bg-[#6f4529] p-2 text-center text-[#fbf3e2] shadow-lg transition-[translate,visibility] duration-400 ease-[cubic-bezier(.22,1,.36,1)] dark:bg-[#4a3426]",
        !isShown && "invisible -translate-y-[calc(100%+2rem)]",
      )}
    >
      <svg viewBox="0 0 194 104" className="block w-full rounded-lg">
        <title>{t("reactions.applause")}</title>
        <rect width="194" height="104" fill={COLORS.cream} />
        <rect y="80" width="194" height="24" fill={COLORS.sand} />
        {TICKS.map(({ angle, isLong, isRed }) => (
          <path
            key={angle}
            d={`M97 18V${isLong ? 30 : 26}`}
            transform={`rotate(${angle} 97 100)`}
            stroke={isRed ? COLORS.tangerine : "#6e5a4a"}
            strokeWidth="2"
          />
        ))}
        <path
          d="M149.2 42A78 78 0 0 1 161.7 56.4"
          fill="none"
          stroke={COLORS.tangerine}
          strokeWidth="8"
        />
        <text
          x="97"
          y="72"
          textAnchor="middle"
          fontSize="12"
          fontWeight="600"
          fill="#6e5a4a"
          className="uppercase"
        >
          {t("reactions.applause")}
        </text>
        <g ref={needleRef} transform={`rotate(${-NEEDLE_RANGE} 97 100)`}>
          <path
            d="M97 100V22"
            stroke={COLORS.ink}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
        <circle cx="97" cy="100" r="11" fill={COLORS.ink} />
      </svg>

      <div className="mt-1.5 flex h-7 items-center justify-center gap-1">
        {isOvation ? (
          <span className="text-lg font-bold text-[#ffe1a0]">
            {t("reactions.ovation")}
          </span>
        ) : (
          clapperIds.slice(0, 7).map((userId) => {
            const user = teamUsers.find(({ id }) => id === userId);
            return (
              <UserAvatar
                key={userId}
                size="sm"
                avatarUrl={user?.avatar_link}
                name={user?.nick}
                className="animate-in zoom-in-50"
              />
            );
          })
        )}
      </div>
    </div>
  );
};
