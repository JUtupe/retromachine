import { WARMUP_GAMES } from "shared/model/warmup/warmup";
import { cn } from "@/lib/utils";

const STEP_DEGREES = 360 / WARMUP_GAMES.length;
const NUMBER_RADIUS = 61;

interface TvKnobProps {
  /** Steps made so far, one per channel; grows with every turn. */
  position: number;
  className?: string;
}

export function TvKnob({ position, className }: TvKnobProps) {
  return (
    <svg
      viewBox="0 0 150 150"
      aria-hidden="true"
      className={cn("block shrink-0", className)}
    >
      <circle cx="75" cy="75" r="74" fill="#1f150f" />
      {WARMUP_GAMES.map(({ id }, index) => {
        const angle = ((index * STEP_DEGREES - 90) * Math.PI) / 180;
        return (
          <text
            key={id}
            x={75 + NUMBER_RADIUS * Math.cos(angle)}
            y={75 + NUMBER_RADIUS * Math.sin(angle)}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#fbf3e2"
            className="font-medium text-xs"
          >
            {index + 1}
          </text>
        );
      })}
      <g
        className="origin-center transition-transform duration-100 ease-out [transform-box:view-box]"
        style={{ transform: `rotate(${position * STEP_DEGREES}deg)` }}
      >
        <circle cx="75" cy="75" r="47" fill="#b9a98f" />
        <circle cx="75" cy="75" r="39" fill="#d8cab0" />
        <rect x="66" y="31" width="18" height="88" rx="9" fill="#b9a98f" />
        <rect x="73" y="33" width="4" height="20" rx="2" fill="#c24e26" />
      </g>
    </svg>
  );
}
