import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReactionType } from "shared/model/retro/reactions";
import Tomato from "@/assets/reactions/tomato.svg";
import { cn } from "@/lib/utils";
import { ClapButton } from "./buttons/ClapButton";
import { ConfettiButton } from "./buttons/ConfettiButton";
import { PlusButton } from "./buttons/PlusButton";
import { RecordButton } from "./buttons/RecordButton";
import { findReactionType } from "./buttons/reactionType";
import { ThrowButton } from "./buttons/ThrowButton";
import { reactionWheelProps } from "./targets";
import type { OpenWheel } from "./useReactionWheel";
import "./reactions.css";

const WHEEL_ID = "reaction-wheel";
/** Coordinates in the SVG viewBox. */
const SIZE = 256;
const MIDDLE = SIZE / 2;
const SEAT_DISTANCE = 86;
const SEAT_COUNT = 6;

/** Both the SVG holes and the buttons scale with the wheel's rendered size. */
const asPercent = (coordinate: number) =>
  `${(Math.round(coordinate) / SIZE) * 100}%`;

/** Seats go clockwise from the top. */
const getSeat = (index: number) => {
  const angle = (index / SEAT_COUNT) * 2 * Math.PI - Math.PI / 2;
  return {
    left: asPercent(MIDDLE + Math.cos(angle) * SEAT_DISTANCE),
    top: asPercent(MIDDLE + Math.sin(angle) * SEAT_DISTANCE),
  };
};
const SEATS = Array.from({ length: SEAT_COUNT }, (_, index) => getSeat(index));

interface ReactionWheelToggleProps {
  isOpen: boolean;
  onToggle: () => void;
}

/** Opens the wheel; takes the first place of the toolbar. */
export const ReactionWheelToggle = ({
  isOpen,
  onToggle,
}: ReactionWheelToggleProps) => {
  const { t } = useTranslation("retro");

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={WHEEL_ID}
      aria-keyshortcuts="R"
      data-testid="reactions-toggle"
      onClick={onToggle}
      className="flex size-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg bg-note px-1 text-xs font-medium text-note-foreground shadow-sm transition outline-none select-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring aria-expanded:ring-3 aria-expanded:ring-accent sm:text-sm"
    >
      <span className="relative">
        <Tomato aria-hidden="true" className="size-7" />
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-4 rounded-full bg-primary px-1 text-[0.625rem] leading-4 font-bold text-primary-foreground max-sm:-top-2 max-sm:-right-2.5"
        >
          +1
        </span>
      </span>
      {/* There is no room for it on a phone. */}
      <span className="max-w-full truncate max-sm:sr-only">
        {t("reactions.title")}
      </span>
    </button>
  );
};

/**
 * Six reactions, each with a gesture of its own, in the holes of a dial from an
 * old telephone.
 */
export const ReactionWheel = ({
  aim,
  className,
}: OpenWheel & { className?: string }) => {
  const { t } = useTranslation("retro");
  /** The one that is pointed at, described over the wheel. */
  const [described, setDescribed] = useState<ReactionType | null>(null);

  return (
    <fieldset
      id={WHEEL_ID}
      aria-label={t("reactions.title")}
      data-testid="reaction-wheel"
      {...reactionWheelProps}
      className={cn(
        "pointer-events-none relative m-0 size-64 min-w-0 border-0 p-0",
        className,
      )}
      onPointerOver={({ target }) => setDescribed(findReactionType(target))}
      onFocus={({ target }) => setDescribed(findReactionType(target))}
      onPointerLeave={({ pointerType }) => {
        // A finger "leaves" as soon as it is lifted.
        if (pointerType === "mouse") setDescribed(null);
      }}
    >
      <p
        className={cn(
          "absolute bottom-full left-1/2 m-0 mb-2 -translate-x-1/2 animate-in rounded-full bg-display px-3 py-1.5 text-xs whitespace-nowrap text-display-foreground shadow-md fade-in-0",
          !described && "pointer-coarse:hidden",
        )}
      >
        {described ? (
          <>
            <strong className="mr-1.5 font-semibold">
              {t(`reactions.${described}.name`)}
            </strong>
            {t(`reactions.${described}.hint`)}
          </>
        ) : (
          t(aim ? "reactions.wheelAimed" : "reactions.wheelShortcut")
        )}
      </p>

      <div className="reaction-wheel-disc relative size-full">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
          className="absolute inset-0 size-full drop-shadow-lg"
        >
          <path
            d="M128 2a126 126 0 1 0 0 252 126 126 0 1 0 0-252zm0 81a45 45 0 1 1 0 90 45 45 0 1 1 0-90z"
            fillRule="evenodd"
            strokeWidth="4"
            className="pointer-events-auto fill-walnut stroke-walnut-deep"
          />
          <g fill="none" strokeWidth="1.5" className="stroke-white/15">
            <circle cx={MIDDLE} cy={MIDDLE} r="121" />
            <circle cx={MIDDLE} cy={MIDDLE} r="50" />
          </g>
          {SEATS.map(({ left, top }) => (
            <circle
              key={`${left} ${top}`}
              cx={left}
              cy={top}
              r="37"
              className="fill-walnut-deep"
            />
          ))}
        </svg>
        <ThrowButton thing="tomato" aim={aim} style={SEATS[0]} />
        <ThrowButton thing="rose" aim={aim} style={SEATS[1]} />
        <PlusButton style={SEATS[2]} />
        <ClapButton style={SEATS[3]} />
        <ConfettiButton style={SEATS[4]} />
        <RecordButton style={SEATS[5]} />
      </div>
    </fieldset>
  );
};
