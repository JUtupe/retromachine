import type { ReactionType } from "shared/model/retro/reactions";

const TYPE = "data-reaction";

/** Marks the button of a reaction. */
export const reactionTypeProps = (type: ReactionType) => ({ [TYPE]: type });

/** Which button it is, or which one it is inside. */
export const findReactionType = (target: EventTarget) =>
  target instanceof Element
    ? ((target.closest(`[${TYPE}]`)?.getAttribute(TYPE) ??
        null) as ReactionType | null)
    : null;
