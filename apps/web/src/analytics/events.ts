import type { PokerDeckId } from "shared/model/poker/poker.types";
import type { ReactionType } from "shared/model/retro/reactions";
import type { RoomState } from "shared/model/retro/stages";
import type { WarmupGameId } from "shared/model/warmup/warmup";
import type { RetroTemplateId } from "@/api/RetroTemplate.service";

/** Errors that stop people from doing what they came for. */
export type AnalyticsError =
  | "sign_in"
  | "invite_open"
  | "invite_join"
  | "invite_decline"
  | "invite_copy"
  | "team_create"
  | "team_save"
  | "team_delete"
  | "team_members"
  | "team_move"
  | "organization_create"
  | "organization_open"
  | "organization_save"
  | "organization_logo"
  | "organization_members"
  | "organization_leave"
  | "organization_delete"
  | "retro_create"
  | "board_save"
  | "poker_decks"
  | "socket";

/**
 * Product events and their parameters. A parameter is a count or a value from
 * a closed list, never a plain `string`: that could carry a name, an id or
 * something that people typed in.
 *
 * Do not name parameters `source`, `medium` or `campaign`: Google Analytics
 * takes them for the origin of the visit.
 */
export type AnalyticsEvents = {
  // getting started
  cta_clicked: {
    placement: "top_bar" | "intro" | "night" | "final" | "footer";
  };
  /** The first sign-in of a new account; the next ones are `login`. */
  sign_up: undefined;
  login: undefined;
  team_created: undefined;
  team_joined: undefined;
  invite_copied: { placement: "team_form" | "retro" };

  // retro
  retro_started: {
    warmup: WarmupGameId | "random" | "none";
    template: RetroTemplateId | "custom";
    columns: number;
  };
  /** Everyone who enters a retro sends it, with the stage they came to. */
  retro_joined: { stage: RoomState };
  /** Sent by the person who changes the stage, so once for the whole team. */
  retro_stage_changed: { stage: RoomState };
  /** Sent by the person who ends the retro, so once for the whole team. */
  retro_ended: { participants: number; cards: number; action_points: number };
  /** Sent by the person who starts the game, so once for the whole team. */
  warmup_played: { game: WarmupGameId };
  /** Once per retro for each person and kind of reaction. */
  reaction_used: { reaction: ReactionType };

  // the rest of the app
  poker_revealed: { deck: PokerDeckKind; participants: number };
  task_created: undefined;
  task_moved: undefined;
  note_added: undefined;
  slot_machine_drawn: { placement: "home" | "retro" };
  vinyl_played: undefined;
  error_shown: { error: AnalyticsError };
};

const DEFAULT_DECKS = ["standard", "tshirt"] as const;
export type PokerDeckKind = (typeof DEFAULT_DECKS)[number] | "custom";

/** Decks made by a team have random ids, which must not be sent. */
export const getPokerDeckKind = (deckId: PokerDeckId): PokerDeckKind =>
  DEFAULT_DECKS.find((id) => id === deckId) ?? "custom";
