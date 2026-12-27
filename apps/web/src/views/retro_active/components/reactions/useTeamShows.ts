import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { TeamReaction } from "shared/model/retro/reactions";
import { useReactions, useTeamReactionListener } from "./ReactionsContext.hook";
import { playReactionSound, type ReactionSound } from "./reactionSounds";
import { getScreen } from "./targets";

interface Show {
  sound: ReactionSound;
  /** Milliseconds; what somebody has thrown has to land first. */
  startsAfter: number;
  /** From the start of the show to the moment that is heard. */
  soundAfter: number;
}

const SHOWS: Record<TeamReaction, Show> = {
  tomato: { sound: "flood", startsAfter: 850, soundAfter: 0 },
  rose: { sound: "roseBed", startsAfter: 850, soundAfter: 0 },
  plus: { sound: "stamp", startsAfter: 150, soundAfter: 180 },
  confetti: { sound: "disco", startsAfter: 350, soundAfter: 300 },
  record: { sound: "recordBreak", startsAfter: 250, soundAfter: 1250 },
};

const thump = () =>
  getScreen()?.animate(
    [{ marginTop: "0" }, { marginTop: "9px" }, { marginTop: "0" }],
    { duration: 170, easing: "ease-out" },
  );

/** What the whole team has done together takes the whole screen for a moment. */
export const useTeamShows = () => {
  const { effects } = useReactions();
  const isCalm = useReducedMotion();
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const current = timers.current;
    return () => {
      for (const timer of current) window.clearTimeout(timer);
      current.clear();
    };
  }, []);

  const after = (delay: number, run: () => void) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, delay);
    timers.current.add(timer);
  };

  useTeamReactionListener((type) => {
    const { sound, startsAfter, soundAfter } = SHOWS[type];
    after(startsAfter, () => effects.current?.playTeamShow(type));
    after(startsAfter + soundAfter, () => {
      playReactionSound(sound);
      if (type === "plus" && !isCalm) thump();
    });
  });
};
