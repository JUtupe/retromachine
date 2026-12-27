import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { Reaction, ThrownThing } from "shared/model/retro/reactions";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { COLORS } from "@/views/retro_active/warmup/stage/painter";
import { createEffects, type ThrowOrigin } from "./canvas/createEffects";
import { getCenter } from "./geometry";
import type { ShownReaction } from "./ReactionsContext.context";
import { useReactionListener, useReactions } from "./ReactionsContext.hook";
import { playReactionSound } from "./reactionSounds";
import { findAvatar, type Landing, locate } from "./targets";
import { useTeamShows } from "./useTeamShows";

const CONFETTI_COLORS = [
  COLORS.mustard,
  COLORS.tangerine,
  COLORS.teal,
  COLORS.mint,
  COLORS.cream,
  "#e4608b",
];

/** From -1 on the left edge of the window to 1 on the right one. */
const getPan = (x: number) => (x / window.innerWidth) * 2 - 1;

const shake = ({ element, target }: Landing) => {
  const isAvatar = target.type === "user";
  element?.animate(
    isAvatar
      ? [
          { transform: "none" },
          { transform: "translateY(-7px) rotate(-24deg)", offset: 0.2 },
          { transform: "translateY(3px) rotate(14deg)", offset: 0.55 },
          { transform: "none" },
        ]
      : [
          { transform: "none" },
          {
            transform: "translateY(-5px) rotate(-0.9deg) scale(0.985)",
            offset: 0.18,
          },
          { transform: "translateY(3px) rotate(0.6deg)", offset: 0.45 },
          { transform: "none" },
        ],
    { duration: isAvatar ? 500 : 380, easing: "ease-out", composite: "add" },
  );
};

/** The place of somebody else: their avatar, or the corner where it would be. */
const getSeat = (userId: string, isCalm: boolean): ThrowOrigin => {
  const avatar = findAvatar(userId);
  if (!avatar) return { x: window.innerWidth - 30, y: 40, size: 30, angle: 0 };
  if (!isCalm) {
    avatar.animate(
      [
        { transform: "none" },
        { transform: "scale(1.3) rotate(-16deg)", offset: 0.45 },
        { transform: "scale(1.16) rotate(20deg)", offset: 0.7 },
        { transform: "none" },
      ],
      { duration: 420, composite: "add" },
    );
  }
  return {
    ...getCenter(avatar.getBoundingClientRect()),
    size: 30,
    angle: 0,
  };
};

/** The canvases with everything that flies, sticks and falls. */
export const ReactionEffects = () => {
  const { effects } = useReactions();
  const { teamUsers } = useRetro();
  const isCalm = useReducedMotion() ?? false;
  const lowRef = useRef<HTMLCanvasElement>(null);
  const highRef = useRef<HTMLCanvasElement>(null);
  useTeamShows();

  useEffect(() => {
    if (!lowRef.current || !highRef.current) return;
    const canvases = { low: lowRef.current, high: highRef.current };
    const created = createEffects(canvases, { isCalm });
    effects.current = created;
    return () => {
      created.destroy();
      effects.current = null;
    };
  }, [effects, isCalm]);

  const getPerson = (userId: string) => {
    const user = teamUsers.find(({ id }) => id === userId);
    return { name: user?.nick ?? "?", avatarUrl: user?.avatar_link ?? null };
  };

  const throwThing = (
    { userId, reaction, origin }: ShownReaction,
    thing: ThrownThing,
    target: Extract<Reaction, { target: unknown }>["target"],
  ) => {
    const landing = locate(target);
    const from = origin
      ? { size: 66, angle: 0, ...origin }
      : getSeat(userId, isCalm);
    playReactionSound("throw", { pan: getPan(from.x) });
    effects.current?.throwThing({
      thing,
      from,
      landing,
      person: getPerson(userId),
      onLand: () => {
        const x = landing.getPoint()?.x ?? from.x;
        playReactionSound(reaction.type === "rose" ? "rose" : "tomato", {
          pan: getPan(x),
        });
        if (!isCalm) shake(landing);
      },
    });
  };

  const fireConfetti = (
    { userId, origin }: ShownReaction,
    power: number,
    angle: number,
  ) => {
    // Mine goes up from the tray, the others' down from their avatars.
    const from = origin ?? getSeat(userId, isCalm);
    const straight = origin ? -Math.PI / 2 : Math.PI / 2;
    playReactionSound("confetti", { pan: getPan(from.x) });
    effects.current?.burst({
      from,
      count: Math.round(50 + power * 170),
      shape: "paper",
      colors: CONFETTI_COLORS,
      direction: straight + (origin ? angle : -angle),
      spread: 0.24 + power * 0.2,
      speed: 620 + power * 820,
      gravity: 520,
      drag: 1.9,
      size: [7, 13],
      lifetime: [1.8, 3.4],
    });
  };

  useReactionListener((shown) => {
    const { reaction } = shown;
    if (reaction.type === "tomato" || reaction.type === "rose") {
      throwThing(shown, reaction.type, reaction.target);
    } else if (reaction.type === "confetti") {
      fireConfetti(shown, reaction.power, reaction.angle);
    }
  });

  return (
    <>
      <canvas
        ref={lowRef}
        data-testid="reaction-stains"
        className="pointer-events-none fixed inset-0 z-20 size-full"
      />
      <canvas
        ref={highRef}
        data-testid="reaction-effects"
        className="pointer-events-none fixed inset-0 z-45 size-full"
      />
    </>
  );
};
