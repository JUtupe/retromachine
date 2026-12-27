export const warmup = {
  title: "Rozgrzewka",
  me: "Ty",
  someone: "Ktoś z zespołu",

  /** The minigames by their id. */
  channels: {
    pump: {
      name: "Pompka",
      description: "Pompuj, aż balon pęknie.",
      control: "Trzymaj uchwyt i ruszaj góra-dół",
      finished: "bum!",
    },
    "baba-jaga": {
      name: "Baba Jaga patrzy",
      description: "Idź, gdy nie patrzy. Stój, gdy patrzy.",
      control: "Przytrzymaj, żeby iść",
      finished: "meta!",
    },
    "jump-rope": {
      name: "Skakanka",
      description: "Lina kręci się coraz szybciej.",
      control: "Kliknij, żeby skoczyć",
      result_one: "{{count}} skok",
      result_few: "{{count}} skoki",
      result_many: "{{count}} skoków",
      result_other: "{{count}} skoku",
    },
    "color-floor": {
      name: "Kolorowa podłoga",
      description: "Zdąż na kolor, zanim reszta zniknie.",
      control: "Ludzik biegnie za kursorem",
      result_one: "{{count}} runda",
      result_few: "{{count}} rundy",
      result_many: "{{count}} rund",
      result_other: "{{count}} rundy",
    },
    crank: {
      name: "Korba",
      description: "Wyciągnij wiadro ze studni.",
      control: "Kręć korbą w kółko",
      finished: "wiadro!",
    },
    pancakes: {
      name: "Naleśniki",
      description: "Ułóż najwyższą wieżę.",
      control: "Kliknij, żeby upuścić",
      result_one: "{{count}} naleśnik",
      result_few: "{{count}} naleśniki",
      result_many: "{{count}} naleśników",
      result_other: "{{count}} naleśnika",
    },
    coconuts: {
      name: "Kokosy",
      description: "Uciekaj, gdy widzisz cień.",
      control: "Ruszaj w lewo i w prawo",
      result: "{{seconds}} s",
    },
    moles: {
      name: "Krety",
      description: "Wal w krety, oszczędzaj jeże.",
      control: "Klikaj w krety",
      result_one: "{{count}} punkt",
      result_few: "{{count}} punkty",
      result_many: "{{count}} punktów",
      result_other: "{{count}} punktu",
    },
  },

  winner: {
    noRivals: "Koniec gry!",
    tie: "Remis!",
    me: "Wygrywasz!",
    player: "Wygrywa {{name}}!",
  },

  tv: {
    label: "Telewizor z rozgrzewkami",
    draw: "Losuj",
    drawing: "Losowanie…",
    drawAgain: "Losuj ponownie",
    start: "Start",
    playAgain: "Jeszcze raz",
    facilitatorOnly: "Losuje i uruchamia prowadzący.",
    results: "Wyniki",
    /** What a screen reader hears when the TV changes. */
    announcements: {
      drawing: "Losowanie trwa…",
      revealed: "Na ekranie: {{name}}",
      playing: "Zaczynamy: {{name}}. {{control}}.",
    },
  },

  /** On the TV before the first draw. */
  testCard: {
    label: "Obraz kontrolny. Zaraz zaczynamy. {{presence}}",
    startingSoon: "Zaraz zaczynamy",
    present: "W pokoju: {{present}}",
    presentOfTeam: "W pokoju: {{present}} z {{team}}",
  },

  guide: {
    title: "Program na dziś",
    hint: "Przed losowaniem możesz skreślić jeden program.",
    skip: "Skreśl",
    skipGame: "Skreśl: {{name}}",
    restore: "Przywróć",
    restoreGame: "Przywróć: {{name}}",
    skippedBy: "Skreśla: {{names}}",
  },

  /** Drawn on the canvas over a game, so they have to be short. */
  stage: {
    ready: "Gotowi?",
    start: "Start!",
    end: "Koniec!",
    out: "Odpadasz!",
    watching: "Oglądasz tę rundę",
    perfect: "Idealnie!",
    babaJaga: {
      count1: "Raz…",
      count2: "Raz, dwa…",
      count3: "Raz, dwa, trzy…",
      looking: "Baba Jaga patrzy!",
    },
    colors: {
      green: "Zielony",
      yellow: "Żółty",
      red: "Czerwony",
      white: "Biały",
    },
  },
} as const;
