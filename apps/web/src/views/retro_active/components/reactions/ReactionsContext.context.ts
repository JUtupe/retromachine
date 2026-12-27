import { createContext, type RefObject } from "react";
import type { Reaction, TeamReaction } from "shared/model/retro/reactions";
import type { Effects, ThrowOrigin } from "./canvas/createEffects";
import type { Point } from "./geometry";

export interface ShownReaction {
  userId: string;
  reaction: Reaction;
  /** Only my own reactions: where on the screen they left my hand. */
  origin?: Point & Partial<ThrowOrigin>;
}

export type ReactionListener = (shown: ShownReaction) => void;
export type TeamReactionListener = (type: TeamReaction) => void;

export interface ReactionsContextValue {
  /** False in the stages without reactions, or when somebody hid them. */
  isActive: boolean;
  myId: string | null;
  /** Shows a reaction here and to the team; false when it is too soon for it. */
  react: (reaction: Reaction, origin?: ShownReaction["origin"]) => boolean;
  /** One +1. Shown at once, sent together with the next ones. */
  addPlus: () => void;
  subscribe: (listener: ReactionListener) => () => void;
  /** For what the whole team has done together. */
  subscribeToTeam: (listener: TeamReactionListener) => () => void;
  /** Particles over the page, for whoever wants to add some. */
  effects: RefObject<Effects | null>;
}

export const ReactionsContext = createContext<ReactionsContextValue>({
  isActive: false,
  myId: null,
  react: () => false,
  addPlus: () => {},
  subscribe: () => () => {},
  subscribeToTeam: () => () => {},
  effects: { current: null },
});
