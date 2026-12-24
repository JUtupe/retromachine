import type { WarmupGesture } from "../warmupChannels";

const TRAILS: Record<WarmupGesture, string> = {
  "up-down": "M30 12v36M24 17l6-7 6 7M24 43l6 7 6-7",
  "left-right": "M12 30h36M17 24l-7 6 7 6M43 24l7 6-7 6",
  circle: "M47 30a17 17 0 1 1-34 0 17 17 0 0 1 34 0M25 7l7 6-7 6",
  tap: "M30 5v5M30 50v5M5 30h5M50 30h5M12 12l4 4M44 44l4 4M48 12l-4 4M16 44l-4 4",
  hold: "M52 30a22 22 0 1 1-44 0 22 22 0 0 1 44 0",
  follow:
    "M30 6v48M6 30h48M24 12l6-6 6 6M24 48l6 6 6-6M12 24l-6 6 6 6M48 24l6 6-6 6",
};

const ANIMATIONS: Record<WarmupGesture, string> = {
  "up-down": "motion-safe:animate-[warmup-up-down_0.9s_ease-in-out_infinite]",
  "left-right":
    "motion-safe:animate-[warmup-left-right_1.3s_ease-in-out_infinite]",
  circle: "motion-safe:animate-[spin_1.2s_linear_infinite]",
  tap: "motion-safe:animate-[warmup-tap_0.8s_infinite]",
  hold: "motion-safe:animate-[warmup-hold_2.2s_infinite]",
  follow: "",
};

/** Shows how to move the finger or the mouse in a game. */
export function GestureIcon({
  gesture,
  className,
}: {
  gesture: WarmupGesture;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      <circle cx="30" cy="30" r="29" fill="#fffdf6" />
      <path
        d={TRAILS[gesture]}
        fill="none"
        stroke="#2a1d14"
        strokeOpacity=".45"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={gesture === "hold" ? "4 7" : undefined}
      />
      <g
        className={`origin-center [transform-box:view-box] ${ANIMATIONS[gesture]}`}
      >
        <circle
          cx="30"
          cy={gesture === "circle" ? 13 : 30}
          r="8"
          fill="#c24e26"
        />
      </g>
    </svg>
  );
}
