import {
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { Portal } from "react-portal";
import type { ReactionTarget, ThrownThing } from "shared/model/retro/reactions";
import Rose from "@/assets/reactions/rose.svg";
import Tomato from "@/assets/reactions/tomato.svg";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { cn } from "@/lib/utils";
import { clamp } from "@/views/retro_active/warmup/stage/painter";
import {
  addSample,
  getCenter,
  getDistance,
  getLandingPoint,
  type Point,
  type PointerSample,
} from "../geometry";
import { useReactions } from "../ReactionsContext.hook";
import {
  findTarget,
  getFloor,
  isInTheOpen,
  isPresent,
  markAimed,
  pickTarget,
} from "../targets";
import { isKeyboardClick } from "./isKeyboardClick";
import { ReactionButton, type SeatProps } from "./ReactionButton";

const DRAWINGS = { tomato: Tomato, rose: Rose };
/** A smaller move is a shaky click. */
const DRAG_DISTANCE = 8;

interface Grip {
  start: Point;
  samples: PointerSample[];
  isDragged: boolean;
  /** It leans back when the hand moves. */
  angle: number;
}

const toPoint = ({ clientX, clientY }: MouseEvent): Point => ({
  x: clientX,
  y: clientY,
});

const placeHeld = (
  element: HTMLElement | null,
  point: Point,
  angle: number,
) => {
  if (!element) return;
  element.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) rotate(${angle}rad)`;
};

interface ThrowButtonProps extends SeatProps {
  thing: ThrownThing;
  /** What a click hits; null: whatever there is to hit. */
  aim: ReactionTarget | null;
}

/** A tomato or a rose: grab it, swing and let go. */
export const ThrowButton = ({ thing, aim, style }: ThrowButtonProps) => {
  const { react } = useReactions();
  const { roomState, discussionCardId } = useRetro();
  const [isHeld, setIsHeld] = useState(false);
  const grip = useRef<Grip>(null);
  const heldRef = useRef<HTMLDivElement>(null);
  const Drawing = DRAWINGS[thing];

  // The marked card stays marked, unless something else is aimed at by hand.
  useEffect(() => {
    markAimed(aim);
    return () => markAimed(null);
  }, [aim]);

  const throwAtAim = (from: Point) => {
    const target =
      aim && isPresent(aim)
        ? aim
        : pickTarget(roomState === "discuss" ? discussionCardId : null);
    if (target) react({ type: thing, target }, from);
  };

  const grab = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = toPoint(event);
    grip.current = {
      start,
      samples: [{ ...start, time: event.timeStamp }],
      isDragged: false,
      angle: 0,
    };
    setIsHeld(true);
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    const held = grip.current;
    if (!held) return;
    const point = toPoint(event);
    const last = held.samples.at(-1) ?? held.start;
    held.angle +=
      (clamp((point.x - last.x) * 0.05, -0.6, 0.6) - held.angle) * 0.3;
    held.samples = addSample(held.samples, { ...point, time: event.timeStamp });
    held.isDragged ||= getDistance(held.start, point) > DRAG_DISTANCE;
    placeHeld(heldRef.current, point, held.angle);
    if (held.isDragged) {
      markAimed(isInTheOpen(point) ? findTarget(point) : null);
    }
  };

  const letGo = () => {
    const held = grip.current;
    grip.current = null;
    setIsHeld(false);
    markAimed(aim);
    return held;
  };

  const release = (event: PointerEvent<HTMLElement>) => {
    const held = letGo();
    if (!held) return;
    const from = toPoint(event);
    if (!held.isDragged) {
      throwAtAim(from);
      return;
    }
    const landing = getLandingPoint(held.samples, event.timeStamp, {
      width: window.innerWidth,
      bottom: getFloor(),
      canDrop: isInTheOpen(from),
    });
    const target = landing && findTarget(landing);
    if (target) react({ type: thing, target }, { ...from, angle: held.angle });
  };

  return (
    <>
      <ReactionButton
        reaction={thing}
        style={style}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={letGo}
        onClick={(event) => {
          if (!isKeyboardClick(event)) return;
          throwAtAim(getCenter(event.currentTarget.getBoundingClientRect()));
        }}
      >
        <Drawing
          aria-hidden="true"
          className={cn(
            "size-full transition-transform duration-300 ease-[cubic-bezier(.3,1.6,.5,1)]",
            isHeld && "scale-75 opacity-15 duration-0",
          )}
        />
      </ReactionButton>

      {isHeld && (
        <Portal>
          <div
            ref={(element) => {
              heldRef.current = element;
              if (grip.current) placeHeld(element, grip.current.start, 0);
            }}
            className="pointer-events-none fixed top-0 left-0 z-45 size-16.5"
          >
            <Drawing aria-hidden="true" className="size-full" />
          </div>
        </Portal>
      )}
    </>
  );
};
