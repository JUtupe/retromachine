import type { RoomState } from "./stages";

/** People react when they talk. In the other stages the team works in silence. */
const REACTION_STAGES: readonly RoomState[] = ["group", "discuss"];

export const canReactDuring = (stage: RoomState): boolean =>
  REACTION_STAGES.includes(stage);

/**
 * Where a throw lands. Everyone has a window of another size and scrolls it on
 * their own, so it is a place on something that all of them have on the screen.
 * `x` and `y` are parts (0-1) of its width and height.
 */
export type ReactionTarget =
  | { type: "card"; cardId: string; x: number; y: number }
  | { type: "user"; userId: string }
  | { type: "screen"; x: number; y: number };

export type Reaction =
  | { type: "tomato"; target: ReactionTarget }
  | { type: "rose"; target: ReactionTarget }
  /** Clicks since the last message, as people click faster than we send. */
  | { type: "plus"; count: number }
  /** Repeated for as long as somebody claps, see CLAP_INTERVAL_MS. */
  | { type: "clap" }
  /** `angle` in radians: 0 is straight ahead, below 0 to the left. */
  | { type: "confetti"; power: number; angle: number }
  | { type: "record" };

export type ReactionType = Reaction["type"];
export type ThrownThing = Extract<Reaction, { target: unknown }>["type"];

/**
 * What the whole team can do together, for a much bigger show than each of them
 * alone. Claps are not here: they have the applause meter.
 */
export type TeamReaction = Exclude<ReactionType, "clap">;

export const MAX_PLUS_COUNT = 20;
export const MAX_CONFETTI_ANGLE = 1.1;

/** Who has not repeated a clap for longer than the timeout, has stopped. */
export const CLAP_INTERVAL_MS = 600;
export const CLAP_TIMEOUT_MS = 1100;

/** The more of the screen a reaction takes, the less often it can be used. */
const COSTS: Record<ReactionType, number> = {
  plus: 1,
  clap: 1,
  tomato: 3,
  rose: 3,
  confetti: 4,
  record: 6,
};
const BURST = 12;
const REFILL_PER_SECOND = 6;

/**
 * Keeps one person from flooding the screens of the others. The web app uses
 * it so that nobody sees their own reaction that the others will not get. The
 * API uses it with more `slack`, as messages can arrive in clumps.
 */
export const createReactionLimiter = (slack = 1) => {
  const capacity = BURST * slack;
  let budget = capacity;
  let checkedAt = Number.NEGATIVE_INFINITY;

  return (type: ReactionType, now: number): boolean => {
    const seconds = Math.max(0, now - checkedAt) / 1000;
    budget = Math.min(capacity, budget + seconds * REFILL_PER_SECOND);
    checkedAt = now;
    if (budget < COSTS[type]) return false;
    budget -= COSTS[type];
    return true;
  };
};

/** Somebody is always making coffee, so a big team need not be complete. */
const WHOLE_TEAM_PART = 0.8;

/** How many people count as the whole team; one is never enough. */
export const getWholeTeamSize = (peopleCount: number): number =>
  Math.max(2, Math.ceil(peopleCount * WHOLE_TEAM_PART));

/** The last person has this much time to join the first one. */
export const TEAM_REACTION_WINDOW_MS = 6000;
/** From one show to the next one of the same kind. */
export const TEAM_REACTION_PAUSE_MS = 10_000;

/** Notices when the whole team uses the same reaction at about the same time. */
export const createTeamReactionDetector = () => {
  const usedAt = new Map<TeamReaction, Map<string, number>>();
  const pausedUntil = new Map<TeamReaction, number>();

  return (
    userId: string,
    type: ReactionType,
    peopleCount: number,
    now: number,
  ): TeamReaction | null => {
    if (type === "clap" || now < (pausedUntil.get(type) ?? 0)) return null;

    const users = usedAt.get(type) ?? new Map<string, number>();
    usedAt.set(type, users.set(userId, now));
    users.forEach((time, id) => {
      if (now - time > TEAM_REACTION_WINDOW_MS) users.delete(id);
    });
    if (users.size < getWholeTeamSize(peopleCount)) return null;

    users.clear();
    pausedUntil.set(type, now + TEAM_REACTION_PAUSE_MS);
    return type;
  };
};
