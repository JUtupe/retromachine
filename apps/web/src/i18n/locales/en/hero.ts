import type { hero as plHero } from "@/i18n/locales/pl/hero";
import type { Translation } from "@/i18n/translation";

export const hero = {
  home: "Retromachine, home page",
  signIn: "Sign in",
  startFree: "Start for free",
  startRetro: "Start a retro for free",

  nav: {
    label: "Page sections",
    howItWorks: "How it works",
    features: "Features",
    planningPoker: "Planning poker",
    faq: "FAQ",
  },

  stages: {
    label: "Retrospective stages",
    warmup: "Warm-up",
    reflection: "Reflection",
    grouping: "Grouping",
    voting: "Voting",
    votingNow: "Now: voting",
    discussion: "Discussion",
  },

  intro: {
    eyebrow: "Online retrospective tool",
    title: "Online retrospectives your <em>team looks forward to</em>",
    lead: "Retromachine takes your team through the whole retro: from a warm-up, through private reflection, grouping and voting, to action points that land on your task board by themselves. It runs in the browser, with nothing to install.",
    seeHow: "See how it works",
    signInNote:
      "Sign in with your Google account. Invite your team with a single link.",
    imageAlt:
      "Voting in Retromachine: the team's cards in the four columns of the Hot Air Balloon template, with a vote counter on every topic",
    timeLeft: "2 minutes 30 seconds left",
  },

  strip: {
    browser: "Nothing to install, runs in the browser",
    facilitator: "The facilitator runs the stages live",
    templates: "<num>21</num> ready-made retro templates",
    themes: "Light and dark mode",
  },

  howItWorks: {
    kicker: "Step by step",
    title: "How a retrospective works in Retromachine",
    lead: "Six stages take the team from a relaxed start to concrete tasks. The facilitator switches the stages, and everyone sees the changes live.",
    steps: {
      warmup:
        "The TV picks a random minigame to start with, such as dodging coconuts or pumping up a balloon. A minute of fun breaks the ice.",
      reflectionTitle: "Private reflection",
      reflection:
        "Everyone writes their cards in peace. The team only sees how many cards there are, so nobody is swayed by the others.",
      grouping:
        "Drag similar cards onto each other. Three versions of “flaky tests” become a single topic.",
      voting:
        "Everyone gets a pool of votes to spread over the topics that really hurt. A counter shows how many votes are left.",
      discussion:
        "Topics line up from the most voted. A clock with a <num>+30</num> button keeps the conversation on time.",
      actionPointsTitle: "Action points",
      actionPoints:
        "Write down what you agree on right away. When the retro ends, it all lands on the team's task board.",
    },
    warmup: {
      title: "Minigames instead of awkward silence",
      text: "Eight short games are waiting in a TV with a dial. Pick one when you create the retro or draw one together. The whole team plays at once, on the same screen, with no rooms to set up and nothing to install.",
      imageAlt:
        "The warm-up TV in Retromachine: six players on a beach run from falling coconuts, with the channel dial next to them",
      caption: "Channel 7: Coconuts. The last one on the beach wins.",
    },
    reflection: {
      title: "Private reflection, shared conclusions",
      text: "While writing, you only see your own cards and the number of cards the rest of the team has. The content is revealed to everyone only at the grouping stage, so every voice carries the same weight.",
      columns: "Columns from one of <num>21</num> templates, or your own",
      ready: "The “ready” switch shows who has already finished",
      notes: "Drag the notes you saved during the sprint straight to the board",
      imageAlt:
        "The reflection stage: a participant's own cards in the columns Sunny sky, Hot air, Sandbags and Storm clouds, and the card counters of the team",
      caption:
        "Marta sees only her own cards and the card counters of the whole team.",
    },
    discussion: {
      title: "Talk about what really matters",
      text: "Retromachine sorts the topics by the number of votes. Everyone sees the topic being discussed, and you add action points in the panel next to it before anyone manages to forget what you agreed on.",
      imageAlt:
        "The discussion stage: a topic about flaky e2e tests with four votes, and three action points in the panel on the right",
      caption: "The topic with the most votes and three action points.",
    },
  },

  board: {
    kicker: "After the retro",
    title: "Action points that don't vanish into the depths of Slack",
    text: "Everything you agree on in a retrospective lands on the team's task board. At the next retro you can see at a glance what got done and what got stuck.",
    columns: "Name the board columns your own way",
    owner: "Every task has an owner",
    filter: "The “Only my tasks” filter shows what's yours",
    imageAlt:
      "The team's task board with the columns To do, In progress, On hold and Done, with action points assigned to Marta, Kuba and Ola",
    caption: "The task board of the Payments team after a retrospective.",
  },

  features: {
    kicker: "Features",
    title: "More than a board with sticky notes",
    lead: "Everything an agile team needs between one sprint and the next, in one place.",
    planningPoker: {
      tag: "Online planning poker",
      title: "Estimate around one table",
      text: "Everyone picks a card, and you reveal the results together. Your team can add its own deck, such as T-shirt sizes or the Fibonacci sequence.",
      imageAlt:
        "Online planning poker in Retromachine: a table with the cards of three people and a deck of cards for estimating",
    },
    slotMachine: {
      tag: "Slot machine",
      title: "Who's running the daily today?",
      text: "Pull the lever, the reels spin, and the machine picks one person from the team.",
      imageAlt:
        "Slot machine: a machine with a lever that has picked a person from the team",
    },
    gramophone: {
      tag: "Gramophone",
      title: "Music for writing cards",
      text: "Put a record on the gramophone and lo-fi, focus music or an elevator tune plays in the background.",
      imageAlt:
        "The gramophone in Retromachine with a record on it and three records to choose from",
    },
    templates: {
      title: "Ready-made retro templates",
      text: "Start, Stop, Continue, 4L, KALM, Glad Sad Mad, Hot Air Balloon and many more. You can also put together your own columns.",
    },
    notes: {
      tag: "Notes",
      title: "Observations saved during the sprint",
      text: "Something crossed your mind on Tuesday? Save a note. Only you can see it until you drag it into the retro.",
    },
  },

  night: {
    kicker: "Dark mode",
    title: "After-hours retros in dark mode",
    text: "Warm, dimmed tones in the style of an old amplifier. Retromachine matches the theme to your system settings, and the switch is always there in the menu.",
    tryFree: "Try it for free",
    imageAlt:
      "The discussion stage in dark mode: a dark background, the team's cards and the action points panel",
    caption: "The same discussion stage in dark mode.",
  },

  faq: {
    kicker: "FAQ",
    title: "Frequently asked questions",
    lead: "Can't find your answer here? Create a team and see for yourself. Your first retro takes just a few minutes to prepare.",
    free: {
      question: "Is Retromachine free?",
      answer:
        "Yes. You create a team, invite people and run online retrospectives at no cost.",
    },
    invite: {
      question: "How do I invite my team to an online retrospective?",
      answer:
        "The facilitator generates an invite link in the team settings and shares it, for example in a chat. Anyone with the link signs in with a Google account and joins the team right away.",
    },
    install: {
      question: "Do participants have to install anything?",
      answer:
        "No. Retromachine runs in the browser, on a computer and on a phone.",
    },
    cards: {
      question: "Can others see my cards before I finish writing?",
      answer:
        "No. During reflection the team only sees how many cards you have. Everyone sees their content only at the grouping stage.",
    },
    planningPoker: {
      question: "Can I use Retromachine for planning poker?",
      answer:
        "Yes. Every team has its own online planning poker table with a ready-made deck and the option to add its own decks.",
    },
    actionPoints: {
      question: "What happens to action points after the retrospective?",
      answer:
        "They land on the team's task board. You can assign them an owner, move them between columns and go over them at the next retro.",
    },
    data: {
      question: "What data do you store about me?",
      answer:
        "To sign you in, we need the name, email address and profile picture from your Google account. The details are in the <privacy>privacy policy</privacy>.",
    },
  },

  final: {
    kicker: "Ready?",
    title: "Your next retro could be the best one yet",
    text: "Create a team in a minute and send the invite link. You'll draw the warm-up game together.",
    seePlanningPoker: "See planning poker",
  },

  footer: {
    about: "An online retrospective and planning poker tool for agile teams.",
    product: "Product",
    planningPoker: "Online planning poker",
    account: "Account",
    createTeam: "Create a team",
    information: "Information",
    privacy: "Privacy policy",
  },
} as const satisfies Translation<typeof plHero, "en">;
