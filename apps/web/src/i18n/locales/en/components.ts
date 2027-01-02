import type { components as plComponents } from "@/i18n/locales/pl/components";
import type { Translation } from "@/i18n/translation";

export const components = {
  loading: "Loading",
  timer: "Timer {{time}}, set the time",

  card: {
    editText: "Edit text",
    save: "Save card",
    createdAt: "Created:",
    updatedAt: "Updated:",
    addVote: "Add a vote",
    removeVote: "Remove a vote",
  },

  column: {
    name: "Column name",
    description: "Description",
    remove: "Delete column",
    editText: "Edit column text",
    addDescription: "Add a description",
    tabs: "Columns",
    numbered: "Column {{number}}",
    suggestions_one: "{{count}} suggested group of cards",
    suggestions_other: "{{count}} suggested groups of cards",
    addCard: "Add a card to the column {{name}}",
    addCardPlaceholder: "Jot down a thought…",
    someoneIsWriting: "someone is writing…",
    teamCards_one: "{{count}} team card",
    teamCards_other: "{{count}} team cards",
  },

  sidebar: {
    title: "Sidebar",
    description: "Displays the mobile sidebar.",
    toggle: "Toggle sidebar",
  },
} as const satisfies Translation<typeof plComponents, "en">;
