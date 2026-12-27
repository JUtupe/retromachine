import type { TeamReaction } from "shared/model/retro/reactions";
import { type Actor } from "../actor";

const LIFETIME = 1.8;
const COLORS: Record<TeamReaction, string> = {
  tomato: "#d93d24",
  rose: "#e4608b",
  plus: "#2a7d6c",
  confetti: "#e2a73a",
  record: "#1f150f",
};

/** Instead of a show, for those who do not want things to move. */
export const createCalmWash = (type: TeamReaction): Actor[] => [
  {
    layer: "show",
    draw: (context, age) => {
      context.globalAlpha =
        Math.sin(Math.min(1, age / LIFETIME) * Math.PI) * 0.4;
      context.fillStyle = COLORS[type];
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
      return age < LIFETIME;
    },
  },
];
