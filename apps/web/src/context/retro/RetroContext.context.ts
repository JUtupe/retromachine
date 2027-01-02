import { createContext } from "react";
import type { Reaction } from "shared/model/retro/reactions";
import type { WarmupProgressCommand } from "shared/model/retro/retro.commands";
import type {
  ReactionsEvent,
  RoomState,
  SlotMachineDrawnEvent,
  WarmupProgressEvent,
} from "shared/model/retro/retro.events";
import type {
  Card,
  CardSuggestion,
  RetroColumn,
  RetroTask,
  User,
  Vote,
} from "shared/model/retro/retroRoom.interface";
import type { UserResponse } from "shared/model/user/user.response";
import type { WarmupGameId, WarmupState } from "shared/model/warmup/warmup";
import type { CardMoveAction } from "@/components/molecules/dragndrop/dragndrop";
import type { SuggestionReveal } from "@/context/retro/suggestionReveal";

export type SlotMachineDrawnListener = (event: SlotMachineDrawnEvent) => void;

export type WarmupProgressListener = (event: WarmupProgressEvent) => void;

export type ReactionsListener = (event: ReactionsEvent) => void;

export interface RetroContextValue {
  retroId: string;
  teamId: string | null;
  columns: RetroColumn[];
  cards: Card[];
  teamUsers: UserResponse[];
  activeUsers: User[];

  // common
  roomState: RoomState;
  nextRoomState: () => void;
  prevRoomState: () => void;
  endRetro: () => void;

  timerEnds: number | null;
  setTimer: (time: number | null) => void;

  ready: boolean;
  setReady: (ready: boolean) => void;
  readyPercentage: number;

  // reflection
  setWriting: (value: boolean, columnId: string) => void;
  createCard: (text: string, columnId: string) => void;
  updateCard: (cardId: string, text: string) => void;
  deleteCard: (cardId: string) => void;
  changeColumnName: (columnId: string, name: string) => void;
  changeColumnDescription: (columnId: string, description: string) => void;
  reorderColumns: (fromColumnId: string, toColumnId: string) => void;

  // group
  slotMachineVisible: boolean;
  setSlotMachineVisible: (visible: boolean) => void;
  drawMachine: () => void;
  highlightedUserId: string | null;
  addDrawSlotMachineListener: (listener: SlotMachineDrawnListener) => void;
  removeDrawSlotMachineListener: (listener: SlotMachineDrawnListener) => void;
  moveCard: (action: CardMoveAction) => void;
  suggestions: CardSuggestion[];
  /** Set while new suggestions appear on the board. */
  suggestionReveal: SuggestionReveal | null;
  skipReveal: () => void;
  markedCardIds: string[];
  isSuggesting: boolean;
  suggestGroups: () => void;
  clearSuggestions: () => void;
  acceptSuggestion: (suggestionId: string) => void;
  rejectSuggestion: (suggestionId: string) => void;
  addCardToSuggestion: (suggestionId: string, cardId: string) => void;

  // vote
  removeVote: (parentCardId: string) => void;
  addVote: (parentCardId: string) => void;
  votes: Vote[];
  maxVotes: number;
  setMaxVotesAmount: (amount: number) => void;

  // discuss
  discussionCardId: string | null;
  setCreatingTask: (creatingTask: boolean) => void;
  createTask: (text: string, ownerId: string) => void;
  updateTask: (
    actionPointId: string,
    userId: string | null,
    text: string,
  ) => void;
  deleteTask: (actionPointId: string) => void;
  tasks: RetroTask[];

  warmup: WarmupState | null;
  startWarmupDraw: () => void;
  startWarmupGame: () => void;
  toggleWarmupSkip: (gameId: WarmupGameId) => void;
  sendWarmupProgress: (progress: WarmupProgressCommand) => void;
  /** Live moves in a warmup game; returns a function that stops listening. */
  subscribeToWarmupProgress: (listener: WarmupProgressListener) => () => void;
  /** The clock shared by everyone in the room. */
  getServerTime: () => number;

  sendReaction: (reaction: Reaction) => void;
  /** Reactions of everyone, mine too; returns a function that stops listening. */
  subscribeToReactions: (listener: ReactionsListener) => () => void;
}

export const RetroContext = createContext<RetroContextValue>({
  retroId: "",
  teamId: null,
  columns: [],
  cards: [],
  teamUsers: [],
  activeUsers: [],

  // common
  roomState: "reflection",
  nextRoomState: () => {},
  prevRoomState: () => {},
  endRetro: () => {},

  timerEnds: null,
  setTimer: () => {},

  ready: false,
  setReady: () => {},
  readyPercentage: 0,

  // reflection
  setWriting: () => {},
  createCard: () => {},
  updateCard: () => {},
  deleteCard: () => {},
  changeColumnName: () => {},
  changeColumnDescription: () => {},
  reorderColumns: () => {},

  // group
  slotMachineVisible: false,
  setSlotMachineVisible: () => {},
  drawMachine: () => {},
  highlightedUserId: null,
  addDrawSlotMachineListener: () => {},
  removeDrawSlotMachineListener: () => {},
  moveCard: () => {},
  suggestions: [],
  suggestionReveal: null,
  skipReveal: () => {},
  markedCardIds: [],
  isSuggesting: false,
  suggestGroups: () => {},
  clearSuggestions: () => {},
  acceptSuggestion: () => {},
  rejectSuggestion: () => {},
  addCardToSuggestion: () => {},

  // vote
  removeVote: () => {},
  addVote: () => {},
  votes: [],
  maxVotes: 0,
  setMaxVotesAmount: () => {},

  // discuss
  discussionCardId: null,
  setCreatingTask: () => {},
  createTask: () => {},
  updateTask: () => {},
  deleteTask: () => {},
  tasks: [],
  warmup: null,
  startWarmupDraw: () => {},
  startWarmupGame: () => {},
  toggleWarmupSkip: () => {},
  sendWarmupProgress: () => {},
  subscribeToWarmupProgress: () => () => {},
  getServerTime: () => Date.now(),
  sendReaction: () => {},
  subscribeToReactions: () => () => {},
});
