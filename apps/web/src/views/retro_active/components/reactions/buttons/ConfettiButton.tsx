import { type PointerEvent, useRef, useState } from "react";
import { MAX_CONFETTI_ANGLE } from "shared/model/retro/reactions";
import { clamp } from "@/views/retro_active/warmup/stage/painter";
import { PartyPopper } from "../drawings/PartyPopper";
import { getCenter, type Point } from "../geometry";
import { useReactions } from "../ReactionsContext.hook";
import { isKeyboardClick } from "./isKeyboardClick";
import { ReactionButton, type SeatProps } from "./ReactionButton";

/** Pulling further than this does not make it any stronger. */
const FULL_PULL = 110;
/** A shorter pull is a click. */
const SHORTEST_PULL = 10;
const CLICK_POWER = 0.4;
/** From the middle of the popper to its mouth and to the end of its string. */
const MOUTH = 24;
const TAIL = 13;

interface Pull {
  power: number;
  /** The popper points away from the hand. */
  angle: number;
}

const NO_PULL: Pull = { power: 0, angle: 0 };

const getPull = (from: Point, to: Point): Pull => {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(x, y);
  if (length < SHORTEST_PULL) return NO_PULL;
  return {
    power: clamp(length / FULL_PULL),
    angle: clamp(
      Math.atan2(-x, Math.max(y, 0.01)),
      -MAX_CONFETTI_ANGLE,
      MAX_CONFETTI_ANGLE,
    ),
  };
};

/** A party popper: the string gives it the power and the direction. */
export const ConfettiButton = ({ style }: SeatProps) => {
  const { react } = useReactions();
  const [pull, setPull] = useState<Pull | null>(null);
  const start = useRef<Point>(null);
  const popperRef = useRef<HTMLSpanElement>(null);
  const { power, angle } = pull ?? NO_PULL;

  const fire = (shot: Pull) => {
    const popper = popperRef.current;
    if (!popper) return;
    // The box of the parent stays put while the popper turns.
    const box = (popper.parentElement ?? popper).getBoundingClientRect();
    const center = getCenter(box);
    const isFired = react(
      {
        type: "confetti",
        power: shot.power || CLICK_POWER,
        angle: shot.angle,
      },
      {
        x: center.x + Math.sin(shot.angle) * MOUTH,
        y: center.y - Math.cos(shot.angle) * MOUTH,
      },
    );
    if (!isFired) return;
    popper.animate(
      [
        {
          transform: `rotate(${shot.angle}rad) translateY(12px) scale(1.1, 0.85)`,
        },
        { transform: "none" },
      ],
      { duration: 320, easing: "cubic-bezier(.3,1.6,.5,1)" },
    );
  };

  const letGo = () => {
    start.current = null;
    setPull(null);
  };

  const toPull = ({ clientX, clientY }: PointerEvent) =>
    start.current && getPull(start.current, { x: clientX, y: clientY });

  return (
    <ReactionButton
      reaction="confetti"
      style={style}
      className={pull ? "z-10" : undefined}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY };
        setPull(NO_PULL);
      }}
      onPointerMove={(event) => {
        const next = toPull(event);
        if (next) setPull(next);
      }}
      onPointerUp={(event) => {
        const shot = toPull(event);
        letGo();
        if (shot) fire(shot);
      }}
      onPointerCancel={letGo}
      onClick={(event) => {
        if (isKeyboardClick(event)) fire(NO_PULL);
      }}
    >
      <span
        ref={popperRef}
        className="relative block size-full"
        style={{ transform: `rotate(${angle}rad)` }}
      >
        <PartyPopper hasString={!pull} className="size-full" />
        {pull && (
          <span
            aria-hidden="true"
            className="absolute left-1/2 w-0.75 -translate-x-1/2 bg-[#c9a987]"
            style={{ top: `calc(50% + ${TAIL}px)`, height: 14 + power * 80 }}
          >
            <span className="absolute top-full left-1/2 size-3.5 -translate-x-1/2 rounded-full border-3 border-[#c9a987]" />
          </span>
        )}
      </span>
      {power > 0 && <PowerRing power={power} />}
    </ReactionButton>
  );
};

/** Closes round the popper as the string gets tighter. */
const PowerRing = ({ power }: { power: number }) => (
  <svg
    viewBox="0 0 80 80"
    aria-hidden="true"
    className="pointer-events-none absolute top-1/2 left-1/2 size-21 -translate-1/2 -rotate-90"
  >
    <circle
      cx="40"
      cy="40"
      r="37"
      fill="none"
      strokeWidth="5"
      pathLength="1"
      strokeDasharray={`${power * 0.8} 1`}
      className="stroke-accent"
    />
  </svg>
);
