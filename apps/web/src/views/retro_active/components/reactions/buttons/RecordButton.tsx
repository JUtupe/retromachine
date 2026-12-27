import { type PointerEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, TURN } from "@/views/retro_active/warmup/stage/painter";
import { RecordDisc } from "../drawings/RecordDisc";
import { getDistance, getHeading, getTurn, type Point } from "../geometry";
import { useReactions } from "../ReactionsContext.hook";
import { isKeyboardClick } from "./isKeyboardClick";
import { ReactionButton, type SeatProps } from "./ReactionButton";

/** One and a half turns, in either direction. */
const NEEDED_ANGLE = TURN * 1.5;
/** The disc grows and moves up, so that the hand does not cover it. */
const LIFT = 58;
const DRAG_DISTANCE = 8;
/** A shorter move says nothing about where the hand is going. */
const STEP = 5;
const CLICK_SPIN_MS = 620;

/**
 * Follows where the hand is going and not where it is around the disc: people
 * draw circles anywhere, usually where they have grabbed it.
 */
interface Spin {
  start: Point;
  last: Point;
  isDragged: boolean;
  heading: number | null;
  turned: number;
}

/** A record to spin until it gets stuck. */
export const RecordButton = ({ style }: SeatProps) => {
  const { react } = useReactions();
  const [isLifted, setIsLifted] = useState(false);
  const spin = useRef<Spin>(null);
  const frame = useRef(0);
  const discRef = useRef<SVGGElement>(null);
  const progressRef = useRef<SVGCircleElement>(null);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const show = (turned: number) => {
    if (discRef.current) {
      discRef.current.style.transform = `rotate(${turned}rad)`;
    }
    progressRef.current?.setAttribute(
      "stroke-dashoffset",
      String(1 - clamp(Math.abs(turned) / NEEDED_ANGLE)),
    );
  };

  const putDown = () => {
    spin.current = null;
    setIsLifted(false);
    show(0);
  };

  const finish = () => {
    putDown();
    react({ type: "record" });
  };

  const spinAlone = () => {
    cancelAnimationFrame(frame.current);
    setIsLifted(true);
    const startedAt = performance.now();
    const turn = (now: number) => {
      const angle = clamp((now - startedAt) / CLICK_SPIN_MS) * NEEDED_ANGLE;
      show(angle);
      if (angle < NEEDED_ANGLE) frame.current = requestAnimationFrame(turn);
      else finish();
    };
    frame.current = requestAnimationFrame(turn);
  };

  const grab = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || isLifted) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY };
    spin.current = {
      start,
      last: start,
      isDragged: false,
      heading: null,
      turned: 0,
    };
    setIsLifted(true);
  };

  const turn = ({ clientX, clientY }: PointerEvent) => {
    const current = spin.current;
    if (!current) return;
    const hand = { x: clientX, y: clientY };
    if (getDistance(current.last, hand) < STEP) return;
    const heading = getHeading(current.last, hand);
    if (current.heading !== null) {
      current.turned += getTurn(current.heading, heading);
    }
    current.last = hand;
    current.heading = heading;
    current.isDragged ||= getDistance(current.start, hand) > DRAG_DISTANCE;
    show(current.turned);
    if (Math.abs(current.turned) >= NEEDED_ANGLE) finish();
  };

  const release = () => {
    if (!spin.current) return;
    const { isDragged } = spin.current;
    putDown();
    if (!isDragged) spinAlone();
  };

  return (
    <ReactionButton
      reaction="record"
      style={style}
      className={isLifted ? "z-10" : undefined}
      onPointerDown={grab}
      onPointerMove={turn}
      onPointerUp={release}
      onPointerCancel={putDown}
      onClick={(event) => {
        if (isKeyboardClick(event) && !isLifted) spinAlone();
      }}
    >
      <svg
        viewBox="0 0 64 64"
        overflow="visible"
        aria-hidden="true"
        className={cn(
          "size-full transition-[translate,scale] duration-200 ease-[cubic-bezier(.3,1.4,.5,1)]",
          isLifted && "scale-210",
        )}
        style={{ translate: isLifted ? `0 ${-LIFT}px` : undefined }}
      >
        <RecordDisc ref={discRef} />
        <circle
          ref={progressRef}
          cx="32"
          cy="32"
          r="30.2"
          fill="none"
          strokeWidth="4"
          pathLength="1"
          strokeDasharray="1 1"
          strokeDashoffset="1"
          transform="rotate(-90 32 32)"
          className="stroke-accent"
        />
      </svg>
    </ReactionButton>
  );
};
