import {
  MAX_CONFETTI_ANGLE,
  MAX_PLUS_COUNT,
  type Reaction,
  type ReactionTarget,
} from "shared/model/retro/reactions";

type Check = (value: unknown) => boolean;
type Fields<Value extends { type: string }> = {
  [Field in Exclude<keyof Value, "type">]-?: Check;
};
/** The fields that each kind of a value has next to its `type`. */
type FieldsByType<Value extends { type: string }> = {
  [Type in Value["type"]]: Fields<Extract<Value, { type: Type }>>;
};

const MAX_ID_LENGTH = 100;

const isId: Check = (value) =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= MAX_ID_LENGTH;

const isBetween =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === "number" && value >= min && value <= max;

/**
 * The rest of the team gets a reaction exactly as it was sent, so it may have
 * nothing except the known fields.
 */
const createCheck = <Value extends { type: string }>(
  fieldsByType: FieldsByType<Value>,
) => {
  const known = new Map<unknown, [string, Check][]>(
    Object.entries<Record<string, Check>>(fieldsByType).map(
      ([type, fields]) => [type, Object.entries(fields)],
    ),
  );

  return (value: unknown): value is Value => {
    if (typeof value !== "object" || value === null) return false;
    const { type, ...rest } = value as Record<string, unknown>;
    const fields = known.get(type);
    return (
      fields !== undefined &&
      Object.keys(rest).length === fields.length &&
      fields.every(([field, check]) => check(rest[field]))
    );
  };
};

const isTarget = createCheck<ReactionTarget>({
  card: { cardId: isId, x: isBetween(0, 1), y: isBetween(0, 1) },
  user: { userId: isId },
  screen: { x: isBetween(0, 1), y: isBetween(0, 1) },
});

const isPlusCount: Check = (value) =>
  Number.isInteger(value) && isBetween(1, MAX_PLUS_COUNT)(value);

export const isReaction = createCheck<Reaction>({
  tomato: { target: isTarget },
  rose: { target: isTarget },
  plus: { count: isPlusCount },
  clap: {},
  confetti: {
    power: isBetween(0, 1),
    angle: isBetween(-MAX_CONFETTI_ANGLE, MAX_CONFETTI_ANGLE),
  },
  record: {},
});
