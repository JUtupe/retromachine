import type { retro as plRetro } from "@/i18n/locales/pl/retro";
import type { Translation } from "@/i18n/translation";

export const retro = {
  stages: {
    warmup: {
      name: "Warm-up",
      you: "The TV picks a minigame, then we all play it at once.",
      facilitator: "Draws a game, presses Start and moves on to the retro.",
      tip: "Not a fan of one of the games? Cross it out in the TV guide before the draw.",
    },
    reflection: {
      name: "Reflection",
      you: "Write your observations in the columns. The rest of the team only sees how many there are.",
      facilitator:
        "Keeps an eye on the time and moves on when the ready bar is full.",
      tip: "Enter saves a card. Your ideas from the sprint are waiting in Notes.",
    },
    group: {
      name: "Grouping",
      you: "Combine cards about the same topic: drag one onto another.",
      facilitator:
        "Can move everyone's cards and change the column order. “Sort similar” brings together cards that look like the same topic.",
      tip: "Drop a card next to the group to take it out.",
    },
    vote: {
      name: "Voting",
      you: "Spend your votes on the topics you want to talk about.",
      facilitator:
        "Sets the vote limit with the thumbs-up button in the toolbar.",
      tip: "You can give one topic several votes.",
    },
    discuss: {
      name: "Discussion",
      you: "We talk about the topics, starting with the most votes, and write down action points.",
      facilitator:
        "Switches topics with the arrows and ends the retro with the flag.",
      tip: "Click the avatar on an action point to choose its owner.",
    },
  },
  stageDial: "Retrospective stages",
  stageHelp: {
    label: "Help: {{stage}}",
    you: "You",
    facilitator: "Facilitator",
    tip: "Tip",
  },

  timer: {
    add: "Add 30 seconds",
    clear: "Clear the timer",
    minutes: "Minutes",
    seconds: "Seconds",
    set: "Set the timer",
  },

  invitation: {
    copy: "Copy invite link",
    prepareError: "The invite link could not be prepared",
    copyError: "The link could not be copied to the clipboard",
  },
  readyUser: "{{name}} (ready)",

  navigation: {
    previousStage: "Previous stage",
    nextStage: "Next stage",
    back: "Back: {{stage}}",
    backUnavailable: "Back: previous stage",
    next: "Next: {{stage}}",
    previousTopic: "Previous topic",
    nextTopic: "Next topic",
  },
  toolbox: {
    openSlotMachine: "Open the slot machine",
    ready: "Mark as ready",
    notReady: "Mark as not ready",
    setVotes: "Set the number of votes",
    decreaseVotes: "Decrease the number of votes",
    increaseVotes: "Increase the number of votes",
    votesLeft_one: "vote",
    votesLeft_other: "votes",
    votesPerPerson_one: "vote per person",
    votesPerPerson_other: "votes per person",
    endRetro: "End the retro",
    endRetroTitle: "End the retro",
    endRetroQuestion: "Are you sure you want to end the retro?",
  },
  reactions: {
    title: "Reactions",
    wheelShortcut: "R aims at the card under the pointer",
    wheelAimed: "A click hits the marked target",
    tomato: { name: "Tomato", hint: "click, or drag and throw" },
    rose: { name: "Rose", hint: "click, or drag and throw" },
    plus: { name: "Plus one", hint: "click fast" },
    clap: { name: "Applause", hint: "press and hold" },
    confetti: { name: "Confetti", hint: "pull and let go" },
    record: { name: "Broken record", hint: "spin it round" },
    applause: "Applause",
    ovation: "Standing ovation!",
    stuck: "We're going round in circles!",
  },
  notes: {
    title: "Notes",
    open: "Open notes",
    openWithNumber: "Open notes ({{number}})",
    tooltip: "Your cards saved for later. Drag them onto the board.",
    add: "New note",
    empty:
      "Create a new note or drag an existing card here to save it for later!",
    private:
      "Only you can see your notes. The rest of the team will see a card once you drag it onto the board.",
  },

  reflection: {
    deleteCard: "Delete card",
  },
  group: {
    hint: "Drag a card onto another one to combine them into one topic. Drop it next to the group to take it out. Hold Shift to spread a group out.",
    suggestions: {
      find: "Sort similar",
      searching: "Searching…",
      skip: "Skip animation",
      clear: "Restore order",
      none: "I can't see any similar cards here. You can combine them yourselves.",
      count_one: "{{count}} similar",
      count_other: "{{count}} similar",
      accept: "Combine",
      reject: "Not the same topic",
      searchingHint: "Looking for similar cards…",
      hint: "These cards look like the same topic. Combine them or turn the suggestion down. Drag out a card that does not fit.",
    },
    topicCards_one: "Topic · {{count}} card",
    topicCards_other: "Topic · {{count}} cards",
  },
  vote: {
    pool: "Your votes:",
    hint: "You can give one topic several votes.",
  },
  discuss: {
    upcoming: "Up next",
    upcomingEmpty:
      "This is the last topic. After it, only the retro summary is left.",
    current: "Now discussing",
    topicNumber: "Topic {{number}}/{{total}}",
    voted: "you voted for this topic",
    actionPoints: "Action points",
    newActionPoint: "New action point…",
    newActionPointLabel: "New action point, press Enter to save",
    deleteActionPoint: "Delete action point",
  },

  create: {
    title: "{{team}} retrospective",
    template: "Template",
    randomizeTemplate: "Random template",
    clearTemplate: "Clear template",
    addColumn: "New column",
    start: "Start the retro",
    startHint: "(the link will be copied to your clipboard)",
    started: "Your retro is ready. The room link is in your clipboard.",
    startedNotCopied:
      "Your retro is ready. Send your team the link from the address bar.",
    warmup: {
      title: "Warm-up",
      none: "No warm-up",
      noneHint: "Skip the warm-up",
      random: "Draw after the start",
      randomHint: "The TV will pick a minigame for the whole team",
      select: "Choose a warm-up",
    },
  },
} as const satisfies Translation<typeof plRetro, "en">;
