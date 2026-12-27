import type { archive as plArchive } from "@/i18n/locales/pl/archive";
import type { Translation } from "@/i18n/translation";

export const archive = {
  title: "Archive",
  empty: {
    title: "An empty crate",
    description:
      "Once a retro ends, its summary lands here: cards, votes and action points.",
  },

  tape: {
    finished: "Retro {{date}} {{time}}",
    running: "Retro in progress, {{date}}",
    recording: "Recording",
    join: "Join",
    stats: {
      cards: "cards",
      topics: "topics",
      votes: "votes",
    },
  },

  summary: {
    title: "Retro {{date}}",
    loadError: "The retro could not be loaded.",
    stillRunning: "This retro is still running.",
    join: "Join the retro",
    backToBoard: "Back to the task board",
    unknownPerson: "Unknown person",

    attendance: {
      title: "Who was there",
      unknown:
        "We don't know. This retro took place before we started recording attendance.",
      incomplete:
        "The list may be incomplete: we were not recording attendance yet when this retro started.",
      nobody: "Nobody joined this retro.",
      cardAuthors: "Card authors",
    },

    actionPoints: {
      title: "Action points",
      fromSnapshot:
        "Just as they were when the retro ended. Changes on the board do not affect them.",
      fromBoard:
        "We have no record of this retro. These are the tasks from it that are on the board today.",
      empty: "No action points.",
    },

    cards: {
      title: "Cards",
      noColumn: "No column",
      empty: "No cards",
      inTopic_one: "{{count}} card in this topic",
      inTopic_other: "{{count}} cards in this topic",
    },
  },
} as const satisfies Translation<typeof plArchive, "en">;
