import type React from "react";
import { cn } from "@/lib/utils";

export type CassetteColor = "teal" | "mustard" | "tangerine" | "recording";

type CassetteProps = {
  date: string;
  time?: string;
  color: CassetteColor;
  /** Spins the reels and lights the lamp, for a retro in progress. */
  isRecording?: boolean;
};

const labelFill: Record<CassetteColor, string> = {
  teal: "fill-[color-mix(in_oklab,var(--primary)_60%,var(--note))]",
  mustard: "fill-accent",
  tangerine: "fill-[color-mix(in_oklab,var(--destructive)_70%,var(--note))]",
  recording: "fill-destructive",
};

/** Decorative: the date is repeated as text by whatever renders the cassette. */
export const Cassette: React.FC<CassetteProps> = ({
  date,
  time,
  color,
  isRecording = false,
}) => {
  return (
    <svg viewBox="0 0 260 156" className="w-full" aria-hidden="true">
      <rect y="4" width="260" height="152" rx="12" className="fill-black/40" />
      <rect width="260" height="152" rx="12" className="fill-display" />

      <rect
        x="16"
        y="13"
        width="228"
        height="104"
        rx="7"
        className="fill-note"
      />
      <rect
        x="16"
        y="46"
        width="228"
        height="60"
        className={labelFill[color]}
      />
      <rect
        x="16"
        y="98"
        width="228"
        height="3"
        className="fill-note opacity-60"
      />
      <text
        x="28"
        y="36"
        className="fill-note-foreground font-mono text-[17px] font-semibold"
      >
        {date}
      </text>
      {isRecording ? (
        <circle
          cx="230"
          cy="30"
          r="5"
          className="fill-destructive motion-safe:animate-pulse"
        />
      ) : (
        time && (
          <text
            x="232"
            y="36"
            textAnchor="end"
            className="fill-muted-foreground font-mono text-[13px]"
          >
            {time}
          </text>
        )
      )}

      <rect
        x="58"
        y="55"
        width="144"
        height="42"
        rx="21"
        className="fill-display"
      />
      <rect
        x="104"
        y="62"
        width="52"
        height="28"
        rx="3"
        className="fill-walnut-deep"
      />
      <Reel cx={80} isSpinning={isRecording} />
      <Reel cx={180} isSpinning={isRecording} />

      <path d="M58 152 68 126H192L202 152Z" className="fill-walnut-deep/60" />
      <circle cx="92" cy="140" r="4" className="fill-display" />
      <circle cx="168" cy="140" r="4" className="fill-display" />
    </svg>
  );
};

const reelY = 76;
const reelTeeth = [0, 60, 120, 180, 240, 300];

const Reel: React.FC<{ cx: number; isSpinning: boolean }> = ({
  cx,
  isSpinning,
}) => (
  <g
    className={cn(
      "origin-center [transform-box:fill-box]",
      isSpinning && "motion-safe:animate-[spin_4s_linear_infinite]",
    )}
  >
    <circle cx={cx} cy={reelY} r="15" className="fill-[#fbf3e2]" />
    <circle cx={cx} cy={reelY} r="6" className="fill-display" />
    {reelTeeth.map((angle) => (
      <rect
        key={angle}
        x={cx - 1.5}
        y={reelY - 14}
        width="3"
        height="6"
        transform={`rotate(${angle} ${cx} ${reelY})`}
        className="fill-display"
      />
    ))}
  </g>
);
