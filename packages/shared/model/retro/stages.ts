/** Stages of a retro in the order the team goes through them. */
export const ROOM_STATES = [
  "warmup",
  "reflection",
  "group",
  "vote",
  "discuss",
] as const;

export type RoomState = (typeof ROOM_STATES)[number];

export const isRoomState = (value: unknown): value is RoomState =>
  ROOM_STATES.some((state) => state === value);

/** The stage after `state`; null after the last one. */
export const getNextStage = (state: RoomState): RoomState | null => {
  const index = ROOM_STATES.indexOf(state);
  return index === -1 ? null : (ROOM_STATES[index + 1] ?? null);
};

/** The stage before `state`; null when there is none to go back to. */
export const getPreviousStage = (
  state: RoomState,
  hasWarmup: boolean,
): RoomState | null => {
  const previous = ROOM_STATES[ROOM_STATES.indexOf(state) - 1] ?? null;
  return previous === "warmup" && !hasWarmup ? null : previous;
};
