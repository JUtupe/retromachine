import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { WsException } from "@nestjs/websockets";
import { MESSAGE_METADATA } from "@nestjs/websockets/constants";
import {
  MAX_VOTES_PER_USER,
  MAX_WARMUP_SCORE,
  type RetroCommands,
} from "shared/model/retro/retro.commands";
import { isRoomState } from "shared/model/retro/stages";
import { isWarmupGameId } from "shared/model/warmup/warmup";
import { isReaction } from "./reaction.validator";

const MAX_DATE_TIMESTAMP = 8_640_000_000_000_000;

type RecordValue = Record<string, unknown>;
type Check = (value: unknown) => boolean;

function isPlainObject(value: unknown): value is RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Upper bound for any text sent over the retro socket (cards, names, tasks). */
export const MAX_COMMAND_TEXT_LENGTH = 5000;

function boundedString(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_COMMAND_TEXT_LENGTH;
}

function nonemptyString(value: unknown): value is string {
  return boundedString(value) && value.trim().length > 0;
}

function safeCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

const isBoolean: Check = (value) => typeof value === "boolean";

const isOwnerId: Check = (value) => value === null || nonemptyString(value);

const isTimestamp: Check = (value) =>
  value === null || (safeCount(value) && value <= MAX_DATE_TIMESTAMP);

const isVotesAmount: Check = (value) =>
  safeCount(value) && value <= MAX_VOTES_PER_USER;

const isBetween =
  (min: number, max: number): Check =>
  (value) =>
    typeof value === "number" && value >= min && value <= max;

const isWarmupPlayerState: Check = (value) =>
  value === "playing" || value === "out" || value === "finished";

/** What every field of a command has to be. */
const COMMAND_FIELDS: {
  [Name in keyof RetroCommands]: {
    [Field in keyof RetroCommands[Name]]-?: Check;
  };
} = {
  command_ready: { readyState: isBoolean },
  command_room_state: { roomState: isRoomState },
  command_timer_change: { timestamp: isTimestamp },
  command_close_room: {},

  command_start_warmup_draw: {},
  command_start_warmup_game: {},
  command_toggle_warmup_skip: { gameId: isWarmupGameId },
  command_warmup_progress: {
    roundId: nonemptyString,
    seq: safeCount,
    state: isWarmupPlayerState,
    score: isBetween(0, MAX_WARMUP_SCORE),
    x: isBetween(0, 1),
    y: isBetween(0, 1),
  },

  command_create_card: {
    id: nonemptyString,
    text: nonemptyString,
    columnId: nonemptyString,
  },
  command_update_card: { cardId: nonemptyString, text: nonemptyString },
  command_delete_card: { cardId: nonemptyString },
  command_write_state: { writeState: isBoolean, columnId: nonemptyString },
  command_change_column_name: {
    columnId: nonemptyString,
    name: nonemptyString,
  },
  command_change_column_description: {
    columnId: nonemptyString,
    description: boundedString,
  },
  command_reorder_columns: {
    fromColumnId: nonemptyString,
    toColumnId: nonemptyString,
  },

  command_card_add_to_card: {
    parentCardId: nonemptyString,
    cardId: nonemptyString,
  },
  command_move_card_to_column: {
    columnId: nonemptyString,
    cardId: nonemptyString,
  },
  command_change_slot_machine_visibility: { isVisible: isBoolean },
  command_draw_slot_machine: {},
  command_suggest_groups: {},
  command_clear_suggestions: {},
  command_accept_suggestion: { suggestionId: nonemptyString },
  command_reject_suggestion: { suggestionId: nonemptyString },
  command_add_card_to_suggestion: {
    suggestionId: nonemptyString,
    cardId: nonemptyString,
  },

  command_vote_on_card: { parentCardId: nonemptyString },
  command_remove_vote_on_card: { parentCardId: nonemptyString },
  command_change_vote_amount: { votesAmount: isVotesAmount },

  command_change_discussion_card: { cardId: nonemptyString },
  command_creating_task_state: { creatingTaskState: isBoolean },
  command_create_action_point: {
    description: nonemptyString,
    ownerId: isOwnerId,
  },
  command_update_action_point: {
    taskId: nonemptyString,
    description: boundedString,
    ownerId: isOwnerId,
  },
  command_delete_action_point: { taskId: nonemptyString },

  command_react: { reaction: isReaction },
};

const fieldsByCommand = new Map<string, Record<string, Check>>(
  Object.entries(COMMAND_FIELDS),
);

export function validateRetroCommand(message: string, data: unknown): boolean {
  const fields = fieldsByCommand.get(message);
  if (!fields) return false;

  const checks = Object.entries(fields);
  // A command without fields may come without a payload.
  if (data === undefined || data === null) return checks.length === 0;
  return (
    isPlainObject(data) && checks.every(([field, check]) => check(data[field]))
  );
}

@Injectable()
export class RetroCommandGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const message = this.reflector.get<string>(
      MESSAGE_METADATA,
      context.getHandler(),
    );
    if (
      !message ||
      !validateRetroCommand(message, context.switchToWs().getData())
    ) {
      throw new WsException("Invalid command payload");
    }
    return true;
  }
}
