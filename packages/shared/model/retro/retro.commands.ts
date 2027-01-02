import type { WarmupGameId, WarmupPlayerState } from "../warmup/warmup";
import type { Reaction } from "./reactions";
import type { RoomState } from "./stages";

export interface UpdateReadyStateCommand {
  readyState: boolean;
}

export interface CreateCardCommand {
  id: string;
  text: string;
  columnId: string;
}

export interface UpdateCardCommand {
  cardId: string;
  text: string;
}

export interface DeleteCardCommand {
  cardId: string;
}

export interface UpdateWriteStateCommand {
  writeState: boolean;
  columnId: string;
}

export interface ChangeColumnNameCommand {
  columnId: string;
  name: string;
}

export interface ChangeColumnDescriptionCommand {
  columnId: string;
  description: string;
}

export interface ReorderColumnsCommand {
  fromColumnId: string;
  toColumnId: string;
}

export interface UpdateCreatingTaskStateCommand {
  creatingTaskState: boolean;
}

export interface UpdateRoomStateCommand {
  roomState: RoomState;
}

export interface ChangeTimerCommand {
  timestamp: number | null;
}

export interface AddCardVoteCommand {
  parentCardId: string;
}

export interface RemoveCardVoteCommand {
  parentCardId: string;
}

export const MAX_VOTES_PER_USER = 99;

export interface ChangeVoteAmountCommand {
  votesAmount: number;
}

export interface AddCardToCardCommand {
  parentCardId: string;
  cardId: string;
}

export interface MoveCardToColumnCommand {
  columnId: string;
  cardId: string;
}

/** Looks for similar cards and puts them next to each other. */
export type SuggestGroupsCommand = Record<string, never>;

/** Takes back all suggestions; the joined topics stay. */
export type ClearSuggestionsCommand = Record<string, never>;

export interface AcceptSuggestionCommand {
  suggestionId: string;
}

export interface RejectSuggestionCommand {
  suggestionId: string;
}

export interface AddCardToSuggestionCommand {
  suggestionId: string;
  cardId: string;
}

export interface CreateTaskCommand {
  description: string;
  ownerId: string | null;
}

export interface DeleteTaskCommand {
  taskId: string;
}

export interface UpdateTaskCommand {
  taskId: string;
  ownerId: string | null;
  description: string;
}

export interface ChangeSlotMachineVisibilityCommand {
  isVisible: boolean;
}

export type DrawMachineCommand = Record<string, never>;

export interface ChangeCurrentDiscussCardCommand {
  cardId: string;
}

export type StartWarmupDrawCommand = Record<string, never>;

export type StartWarmupGameCommand = Record<string, never>;

export type CloseRoomCommand = Record<string, never>;

/** Crosses a game out of the draw, or brings it back when already crossed out. */
export interface ToggleWarmupSkipCommand {
  gameId: WarmupGameId;
}

/** Highest score a warmup game may report. */
export const MAX_WARMUP_SCORE = 10_000;

export interface WarmupProgressCommand {
  roundId: string;
  /** Grows with every message, so a late one cannot undo a newer one. */
  seq: number;
  state: WarmupPlayerState;
  score: number;
  x: number;
  y: number;
}

export interface ReactCommand {
  reaction: Reaction;
}

/** Every command of the `retro` socket with its payload. */
export interface RetroCommands {
  command_ready: UpdateReadyStateCommand;
  command_room_state: UpdateRoomStateCommand;
  command_timer_change: ChangeTimerCommand;
  command_close_room: CloseRoomCommand;

  command_start_warmup_draw: StartWarmupDrawCommand;
  command_start_warmup_game: StartWarmupGameCommand;
  command_toggle_warmup_skip: ToggleWarmupSkipCommand;
  command_warmup_progress: WarmupProgressCommand;

  command_create_card: CreateCardCommand;
  command_update_card: UpdateCardCommand;
  command_delete_card: DeleteCardCommand;
  command_write_state: UpdateWriteStateCommand;
  command_change_column_name: ChangeColumnNameCommand;
  command_change_column_description: ChangeColumnDescriptionCommand;
  command_reorder_columns: ReorderColumnsCommand;

  command_card_add_to_card: AddCardToCardCommand;
  command_move_card_to_column: MoveCardToColumnCommand;
  command_change_slot_machine_visibility: ChangeSlotMachineVisibilityCommand;
  command_draw_slot_machine: DrawMachineCommand;
  command_suggest_groups: SuggestGroupsCommand;
  command_clear_suggestions: ClearSuggestionsCommand;
  command_accept_suggestion: AcceptSuggestionCommand;
  command_reject_suggestion: RejectSuggestionCommand;
  command_add_card_to_suggestion: AddCardToSuggestionCommand;

  command_vote_on_card: AddCardVoteCommand;
  command_remove_vote_on_card: RemoveCardVoteCommand;
  command_change_vote_amount: ChangeVoteAmountCommand;

  command_change_discussion_card: ChangeCurrentDiscussCardCommand;
  command_creating_task_state: UpdateCreatingTaskStateCommand;
  command_create_action_point: CreateTaskCommand;
  command_update_action_point: UpdateTaskCommand;
  command_delete_action_point: DeleteTaskCommand;

  command_react: ReactCommand;
}
