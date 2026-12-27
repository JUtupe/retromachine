import { useContext, useEffect, useRef } from "react";
import {
  type ReactionListener,
  ReactionsContext,
  type TeamReactionListener,
} from "./ReactionsContext.context";

export const useReactions = () => useContext(ReactionsContext);

/** Calls the newest `listener`, without a new subscription for each of them. */
const useSubscription = <Message>(
  subscribe: (listener: (message: Message) => void) => () => void,
  listener: (message: Message) => void,
) => {
  const latest = useRef(listener);

  useEffect(() => {
    latest.current = listener;
  });

  useEffect(() => subscribe((message) => latest.current(message)), [subscribe]);
};

/** Hears every reaction, mine and the others'. */
export const useReactionListener = (listener: ReactionListener) =>
  useSubscription(useReactions().subscribe, listener);

/** Hears when the whole team has used the same reaction together. */
export const useTeamReactionListener = (listener: TeamReactionListener) =>
  useSubscription(useReactions().subscribeToTeam, listener);
