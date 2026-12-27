import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/components/molecules/user_avatar/UserAvatar";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { cn } from "@/lib/utils";
import { COLORS } from "@/views/retro_active/warmup/stage/painter";
import { type ComboTier, getComboTier, getMilestone } from "./combo";
import { getCenter } from "./geometry";
import { useReactionListener, useReactions } from "./ReactionsContext.hook";
import { playReactionSound } from "./reactionSounds";

const COMBO_TIMEOUT_MS = 1400;
/** Above this many the digits stop growing. */
const LARGEST_AT = 24;

const TIER_CLASSES: Record<ComboTier, string> = {
  0: "bg-display text-display-foreground",
  1: "bg-[#e2a73a] text-[#2a1d14]",
  2: "bg-[#c24e26] text-white",
  3: "bg-[#c24e26] text-[#ffe1a0] ring-4 ring-[#e2a73a]",
};

interface Combo {
  /** A person can start a new combo while the last one is flying away. */
  id: number;
  userId: string;
  count: number;
}

/** Everyone's +1: they add up while they keep coming, then fly away. */
export const ComboLane = () => {
  const { effects } = useReactions();
  const { teamUsers } = useRetro();
  const [combos, setCombos] = useState<Combo[]>([]);
  const live = useRef(new Map<string, Combo & { timer: number }>());
  const nextId = useRef(0);
  const bubbles = useRef(new Map<number, HTMLElement>());

  useEffect(() => {
    const current = live.current;
    return () => {
      for (const { timer } of current.values()) window.clearTimeout(timer);
      current.clear();
    };
  }, []);

  const celebrate = (id: number, count: number) => {
    playReactionSound("milestone", { combo: count, pan: 0.6 });
    const bubble = bubbles.current.get(id);
    if (!bubble) return;
    effects.current?.burst({
      from: getCenter(bubble.getBoundingClientRect()),
      count: 18,
      shape: "drop",
      colors: [COLORS.amber, COLORS.mustard, COLORS.tangerine],
      direction: -Math.PI / 2,
      spread: Math.PI,
      speed: 300,
      gravity: 260,
      drag: 2,
      size: [2, 4.5],
      lifetime: [0.4, 0.9],
    });
  };

  useReactionListener(({ userId, reaction }) => {
    if (reaction.type !== "plus") return;
    const last = live.current.get(userId);
    window.clearTimeout(last?.timer);
    const before = last?.count ?? 0;
    const combo = {
      id: last?.id ?? nextId.current++,
      userId,
      count: before + reaction.count,
    };
    const timer = window.setTimeout(() => {
      live.current.delete(userId);
      setCombos((all) => all.filter(({ id }) => id !== combo.id));
    }, COMBO_TIMEOUT_MS);
    live.current.set(userId, { ...combo, timer });
    setCombos((all) =>
      last
        ? all.map((it) => (it.id === combo.id ? combo : it))
        : [...all, combo],
    );

    playReactionSound("plus", { combo: combo.count, pan: 0.6 });
    const milestone = getMilestone(before, combo.count);
    if (milestone) celebrate(combo.id, milestone);
  });

  return (
    <LazyMotion features={domAnimation}>
      <ul
        data-testid="reaction-combos"
        className="pointer-events-none fixed right-3 bottom-60 z-40 m-0 flex list-none flex-col-reverse items-end gap-2 p-0"
      >
        <AnimatePresence>
          {combos.map(({ id, userId, count }) => {
            const user = teamUsers.find((it) => it.id === userId);
            return (
              <m.li
                key={id}
                ref={(element) => {
                  if (element) bubbles.current.set(id, element);
                  else bubbles.current.delete(id);
                }}
                data-testid="reaction-combo"
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{
                  y: -150,
                  scale: 0.7,
                  opacity: 0,
                  transition: { duration: 0.7, ease: [0.5, -0.4, 0.8, 0.6] },
                }}
                transition={{ type: "spring", duration: 0.3, bounce: 0.5 }}
                className={cn(
                  "flex origin-bottom-right items-center gap-2 rounded-2xl py-1 pr-3 pl-1.5 shadow-lg",
                  TIER_CLASSES[getComboTier(count)],
                )}
              >
                <UserAvatar
                  size="sm"
                  avatarUrl={user?.avatar_link}
                  name={user?.nick}
                />
                <ComboCount count={count} />
              </m.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </LazyMotion>
  );
};

const ComboCount = ({ count }: { count: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isCalm = useReducedMotion();

  useEffect(() => {
    if (isCalm || count === 0) return;
    const tilt = Math.random() * 14 - 7;
    ref.current?.animate(
      [{ transform: `scale(1.45) rotate(${tilt}deg)` }, { transform: "none" }],
      { duration: 170, easing: "ease-out" },
    );
  }, [count, isCalm]);

  return (
    <span
      ref={ref}
      className="inline-block origin-[30%_60%] font-mono leading-tight font-bold tabular-nums"
      style={{ fontSize: 20 + Math.min(count, LARGEST_AT) * 1.15 }}
    >
      +{count}
    </span>
  );
};
