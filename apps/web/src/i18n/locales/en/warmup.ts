import type { warmup as plWarmup } from "@/i18n/locales/pl/warmup";
import type { Translation } from "@/i18n/translation";

export const warmup = {
  title: "Warm-up",
  me: "You",
  someone: "Someone from the team",

  channels: {
    pump: {
      name: "Pump it up",
      description: "Pump until the balloon pops.",
      control: "Hold the handle and move up and down",
      finished: "boom!",
    },
    "baba-jaga": {
      name: "Red light, green light",
      description: "Walk while she counts. Freeze when she looks.",
      control: "Press and hold to walk",
      finished: "finish!",
    },
    "jump-rope": {
      name: "Jump rope",
      description: "The rope spins faster and faster.",
      control: "Click to jump",
      result_one: "{{count}} jump",
      result_other: "{{count}} jumps",
    },
    "color-floor": {
      name: "Disco floor",
      description: "Reach the right color before the rest is gone.",
      control: "Your character follows the cursor",
      result_one: "{{count}} round",
      result_other: "{{count}} rounds",
    },
    crank: {
      name: "Wishing well",
      description: "Pull the bucket out of the well.",
      control: "Turn the crank round and round",
      finished: "bucket!",
    },
    pancakes: {
      name: "Pancakes",
      description: "Stack the tallest tower.",
      control: "Click to drop",
      result_one: "{{count}} pancake",
      result_other: "{{count}} pancakes",
    },
    coconuts: {
      name: "Coconuts",
      description: "Run when you see a shadow.",
      control: "Move left and right",
      result: "{{seconds}} s",
    },
    moles: {
      name: "Whack-a-mole",
      description: "Whack the moles, spare the hedgehogs.",
      control: "Click the moles",
      result_one: "{{count}} point",
      result_other: "{{count}} points",
    },
  },

  winner: {
    noRivals: "Game over!",
    tie: "It's a tie!",
    me: "You win!",
    player: "{{name}} wins!",
  },

  tv: {
    label: "Warm-up TV",
    draw: "Draw a game",
    drawing: "Drawing…",
    drawAgain: "Draw again",
    start: "Start",
    playAgain: "Play again",
    facilitatorOnly: "The facilitator draws and starts the games.",
    results: "Results",
    announcements: {
      drawing: "Drawing a game…",
      revealed: "On screen: {{name}}",
      playing: "Here we go: {{name}}. {{control}}.",
    },
  },

  testCard: {
    label: "Test card. Starting soon. {{presence}}",
    startingSoon: "Starting soon",
    present: "In the room: {{present}}",
    presentOfTeam: "In the room: {{present}} of {{team}}",
  },

  guide: {
    title: "Today's TV guide",
    hint: "Before the draw you can cross out one show.",
    skip: "Cross out",
    skipGame: "Cross out: {{name}}",
    restore: "Restore",
    restoreGame: "Restore: {{name}}",
    skippedBy: "Crossed out by: {{names}}",
  },

  stage: {
    ready: "Ready?",
    start: "Go!",
    end: "Finish!",
    out: "You're out!",
    watching: "You are watching this round",
    perfect: "Perfect!",
    babaJaga: {
      count1: "One…",
      count2: "One, two…",
      count3: "One, two, three…",
      looking: "Red light!",
    },
    colors: {
      green: "Green",
      yellow: "Yellow",
      red: "Red",
      white: "White",
    },
  },
} as const satisfies Translation<typeof plWarmup, "en">;
