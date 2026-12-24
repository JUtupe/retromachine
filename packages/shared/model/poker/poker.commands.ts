import type { PokerCard, PokerDeckId } from "./poker.types";

export interface SelectPokerDeckCommand {
  deckId: PokerDeckId;
}

export interface SelectPokerCardCommand {
  card: PokerCard | null;
}

export type RevealPokerCardsCommand = Record<string, never>;

export type ClearPokerTableCommand = Record<string, never>;

/** Every command of the `poker` socket with its payload. */
export interface PokerCommands {
  command_select_deck: SelectPokerDeckCommand;
  command_select_card: SelectPokerCardCommand;
  command_reveal_cards: RevealPokerCardsCommand;
  command_clear_table: ClearPokerTableCommand;
}
