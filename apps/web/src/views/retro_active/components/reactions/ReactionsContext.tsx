import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  canReactDuring,
  createReactionLimiter,
  MAX_PLUS_COUNT,
  type Reaction,
  type ReactionType,
  type TeamReaction,
} from "shared/model/retro/reactions";
import { trackEvent } from "@/analytics/analytics";
import { useRetro } from "@/context/retro/RetroContext.hook";
import { useUser } from "@/context/user/UserContext.hook";
import { usePreferencesStore } from "@/store/usePreferencesStore";
import type { Effects } from "./canvas/createEffects";
import {
  ReactionsContext,
  type ShownReaction,
} from "./ReactionsContext.context";
import { preloadReactionSounds } from "./reactionSounds";

/** Nobody clicks faster than MAX_PLUS_COUNT times in this time. */
const PLUS_INTERVAL_MS = 250;

/** Passes messages from one place to whoever listens. Never changes. */
const useChannel = <Message,>() => {
  const listeners = useRef(new Set<(message: Message) => void>());

  const subscribe = useCallback((listener: (message: Message) => void) => {
    const current = listeners.current;
    current.add(listener);
    return () => {
      current.delete(listener);
    };
  }, []);

  const publish = useCallback((message: Message) => {
    for (const listener of listeners.current) listener(message);
  }, []);

  return { subscribe, publish };
};

/**
 * Passes reactions between the tray, the socket and whatever shows them. My own
 * ones are shown at once and skipped when they come back from the server.
 */
export const ReactionsProvider = ({ children }: PropsWithChildren) => {
  const { roomState, sendReaction, subscribeToReactions } = useRetro();
  const { user } = useUser();
  const showReactions = usePreferencesStore((state) => state.showReactions);
  const isActive = showReactions && canReactDuring(roomState);
  const myId = user?.id ?? null;

  const { subscribe, publish: show } = useChannel<ShownReaction>();
  const { subscribe: subscribeToTeam, publish: startShow } =
    useChannel<TeamReaction>();
  const effects = useRef<Effects | null>(null);
  const limiter = useRef<ReturnType<typeof createReactionLimiter>>(undefined);
  /** Kinds used in this retro; people click far too often to count it all. */
  const usedTypes = useRef(new Set<ReactionType>());
  const unsentPluses = useRef(0);
  const plusTimer = useRef<number>(undefined);

  const send = useCallback(
    (reaction: Reaction) => {
      limiter.current ??= createReactionLimiter();
      if (!limiter.current(reaction.type, Date.now())) return false;
      sendReaction(reaction);
      if (!usedTypes.current.has(reaction.type)) {
        usedTypes.current.add(reaction.type);
        trackEvent("reaction_used", { reaction: reaction.type });
      }
      return true;
    },
    [sendReaction],
  );

  const react = useCallback(
    (reaction: Reaction, origin?: ShownReaction["origin"]) => {
      if (!myId || !send(reaction)) return false;
      show({ userId: myId, reaction, origin });
      return true;
    },
    [myId, send, show],
  );

  const sendPluses = useCallback(() => {
    plusTimer.current = undefined;
    const count = Math.min(unsentPluses.current, MAX_PLUS_COUNT);
    if (count === 0) return;
    if (send({ type: "plus", count })) unsentPluses.current -= count;
    plusTimer.current = window.setTimeout(sendPluses, PLUS_INTERVAL_MS);
  }, [send]);

  const addPlus = useCallback(() => {
    if (!myId) return;
    show({ userId: myId, reaction: { type: "plus", count: 1 } });
    unsentPluses.current += 1;
    if (plusTimer.current === undefined) sendPluses();
  }, [myId, show, sendPluses]);

  useEffect(() => {
    if (!isActive) return;
    preloadReactionSounds();
    const unsubscribe = subscribeToReactions((event) => {
      // The browser paints nothing in a hidden tab: they would all wait there
      // and hit at once when somebody comes back.
      if (document.hidden) return;
      for (const reaction of event.reactions) {
        if (reaction.userId !== myId) show(reaction);
      }
      for (const type of event.teamReactions) startShow(type);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(plusTimer.current);
      plusTimer.current = undefined;
      unsentPluses.current = 0;
    };
  }, [isActive, myId, show, startShow, subscribeToReactions]);

  const value = useMemo(
    () => ({
      isActive,
      myId,
      react,
      addPlus,
      subscribe,
      subscribeToTeam,
      effects,
    }),
    [isActive, myId, react, addPlus, subscribe, subscribeToTeam],
  );

  return <ReactionsContext value={value}>{children}</ReactionsContext>;
};
