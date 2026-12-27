import type { poker as plPoker } from "@/i18n/locales/pl/poker";
import type { Translation } from "@/i18n/translation";

export const poker = {
  table: {
    label: "Poker table",
    cardsCount: "Cards on the table",
    revealCards: "Reveal cards",
    revealAgain: "Reveal again",
    clear: "Clear the table",
    newRound: "New round",
  },
  player: {
    thinking: "thinking",
    noCard: "none",
    cardPicked: "Card picked",
  },
  result: {
    noVotes: "Nobody picked a card",
    agreed: "Consensus",
    topCards: "Most common",
    twoTopCards: "{{first}} and {{second}}",
    noTopCards: "none",
    average: "Average",
    range: "Range",
  },
  toolbar: {
    label: "Pick your estimate",
    select: "Pick card {{card}}",
    selectWithVotes: "Pick card {{card}}, votes: {{votes}}",
    deselect: "Put back card {{card}}",
    deselectWithVotes: "Put back card {{card}}, votes: {{votes}}",
  },
  defaultDecks: {
    tshirt: "T-shirt deck",
    standard: "Standard deck",
  },
  picker: {
    title: "Pick a deck of cards",
    description:
      "Pick the scale your team will use for estimates, or add a deck of your own.",
    editDeck: "Edit deck {{name}}",
    deleteDeck: "Delete deck {{name}}",
    addDeck: "Add your own deck",
    loadError: "The decks could not be loaded",
  },
  deletion: {
    title: "Delete the deck?",
    description:
      "The deck “{{name}}” will be deleted for the whole team. This cannot be undone.",
    confirm: "Delete deck",
    deleted: "Deck “{{name}}” deleted",
    error: "The deck could not be deleted",
  },
  editor: {
    newTitle: "New deck",
    editTitle: "Edit deck",
    description: "Everyone in the team will be able to use this deck.",
    backToList: "Back to the list of decks",
    name: "Deck name",
    namePlaceholder: "e.g. Fibonacci",
    cards: "Cards",
    cardsHint:
      "Separate cards with commas. {{minCards}} to {{maxCards}} cards, up to {{maxCardLength}} characters each.",
    preview: "Deck preview",
    emptyPreview: "Your cards will show up here",
    add: "Add deck",
    saveChanges: "Save changes",
    saved: "Deck saved",
    saveError: "The deck could not be saved",
    errors: {
      invalidDeck: "This deck is not valid",
      nameRequired: "The deck needs a name",
      nameTooLong:
        "The deck name can have at most {{maxNameLength}} characters",
      invalidCards: "The list of cards is not valid",
      tooFewCards: "The deck needs at least {{minCards}} cards",
      tooManyCards: "The deck can have at most {{maxCards}} cards",
      cardTooLong:
        "Card “{{card}}” is too long (up to {{maxCardLength}} characters)",
      duplicateCard: "Card “{{card}}” appears more than once",
    },
  },
} as const satisfies Translation<typeof plPoker, "en">;
