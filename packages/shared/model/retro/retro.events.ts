import type { SocketErrorEvent } from "../socket";
import type { WarmupPlayer, WarmupState } from "../warmup/warmup";
import type { Reaction, TeamReaction } from "./reactions";
import type {
  Card,
  CardSuggestion,
  RetroColumn,
  RetroTask,
  User,
  Vote,
} from "./retroRoom.interface";
import type { RoomState } from "./stages";

export type { RoomState };

export interface TimerChangedEvent {
  timerEnds: number | null; //timestamp
}

export interface SlotMachineDrawnEvent {
  /** Null when nobody in the room has a card. */
  highlightedUserId: string | null;
  actorId: string;
}

export interface ColumnNameChangedEvent {
  columnId: string;
  name: string;
}

export interface ColumnDescriptionChangedEvent {
  columnId: string;
  description: string;
}

export interface ColumnsReorderedEvent {
  columnIds: string[];
}

export interface RoomSyncEvent {
  id: string;
  teamId: string;
  retroColumns: RetroColumn[];

  roomState: RoomState;
  users: User[];
  usersReady: number;
  createdDate: Date;
  cards: Card[];

  // timer
  timerEnds: number | null;
  serverTime: number;

  // group
  slotMachineVisible: boolean;
  highlightedUserId: string | null;
  suggestions: CardSuggestion[];
  /** True while the server looks for similar cards. */
  isSuggesting: boolean;

  // vote
  maxVotes: number;
  votes: Vote[];

  // discuss
  discussionCardId: string | null;
  tasks: RetroTask[];
  warmup: WarmupState | null;
}

/** Live state of a warmup round, sent a few times per second during a game. */
export interface WarmupProgressEvent {
  roundId: string;
  players: WarmupPlayer[];
}

/** Reactions of the whole team from the last moment, in order. */
export interface ReactionsEvent {
  reactions: { userId: string; reaction: Reaction }[];
  /** What the whole team has just done together. Usually nothing. */
  teamReactions: TeamReaction[];
}

/** Every event the `retro` socket sends, with its payload. */
export interface RetroEvents {
  error: SocketErrorEvent;
  event_room_sync: RoomSyncEvent;
  event_team_users_change: void;
  event_close_room: void;
  event_timer_change: TimerChangedEvent;
  event_warmup_progress: WarmupProgressEvent;
  event_column_name_changed: ColumnNameChangedEvent;
  event_column_description_changed: ColumnDescriptionChangedEvent;
  event_columns_reordered: ColumnsReorderedEvent;
  event_slot_machine_drawn: SlotMachineDrawnEvent;
  event_reactions: ReactionsEvent;
  /** Only for the person who asked: no cards are similar enough. */
  event_no_suggestions: void;
}
